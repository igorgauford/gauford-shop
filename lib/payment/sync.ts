import { db } from "@/lib/db";
import { getPagbankOrder } from "@/lib/payment/pagbank";
import {
  markOrderPaid,
  markOrderRefunded,
  restoreStockAndCoupon,
} from "@/lib/payment/effects";
import { syncNupayOrderPayment } from "@/lib/payment/nupay-sync";
import { syncNowpaymentsOrderPayment } from "@/lib/payment/nowpayments-sync";
import { syncMercadopagoOrderPayment } from "@/lib/payment/mercadopago-sync";

export { restoreStockAndCoupon } from "@/lib/payment/effects";

/**
 * Consulta o gateway do pagamento e aplica a situação REAL da cobrança ao
 * pedido. É a única porta de confirmação de pagamento do marketplace: o
 * webhook nunca confia no corpo da notificação — ele chama esta função,
 * que reconsulta a API do gateway (PagBank ou NuPay, conforme o provedor
 * gravado no pagamento). Todas as transições são idempotentes (webhook
 * repetido não duplica lançamento no livro).
 */
export async function syncOrderPayment(orderId: number): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: true },
  });
  if (!order) return "pedido inexistente";
  const payment = order.payments[0];
  if (!payment) return "pagamento inexistente";

  if (payment.provider === "NUPAY") {
    return syncNupayOrderPayment(orderId);
  }

  if (payment.provider === "NOWPAYMENTS") {
    return syncNowpaymentsOrderPayment(orderId);
  }

  if (payment.provider === "MERCADOPAGO") {
    return syncMercadopagoOrderPayment(orderId);
  }

  if (!payment.providerOrderId) return "pagamento sem id no PagBank";

  const remote = await getPagbankOrder(payment.providerOrderId);
  const charge = remote.charges[0];
  if (!charge) return "sem cobranca no PagBank";

  /* ------------------------------ Pago ------------------------------ */
  if (charge.status === "PAID" && payment.status !== "PAID") {
    await db.payment.update({
      where: { id: payment.id },
      data: { providerChargeId: charge.id },
    });
    await markOrderPaid(order, payment, {
      providerLabel: "PagBank",
      methodLabel: "Pix (PagBank)",
      feeCents: charge.feeCents ?? null,
    });
    return "pagamento confirmado";
  }

  /* --------------------------- Reembolsado --------------------------- */
  if (charge.status === "REFUNDED" && payment.status === "PAID") {
    await db.payment.update({
      where: { id: payment.id },
      data: { providerChargeId: charge.id },
    });
    await markOrderRefunded(order, payment, "PagBank");
    return "reembolso confirmado";
  }

  /* --------------------- Cancelado antes de pagar -------------------- */
  if (
    (charge.status === "CANCELED" || charge.status === "CANCELLED") &&
    payment.status === "PENDING"
  ) {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", providerChargeId: charge.id },
    });
    await db.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    await restoreStockAndCoupon(order.id);
    return "pagamento cancelado";
  }

  if (charge.status === "DECLINED" && payment.status === "PENDING") {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", providerChargeId: charge.id },
    });
    return "pagamento recusado";
  }

  return `sem mudanca (PagBank: ${charge.status})`;
}
