import { db } from "@/lib/db";
import {
  markOrderPaid,
  markOrderRefunded,
  restoreStockAndCoupon,
} from "@/lib/payment/effects";
import {
  getMercadopagoPayment,
  mercadopagoFeeCents,
  searchMercadopagoPaymentsByReference,
  type MercadopagoPayment,
} from "@/lib/payment/mercadopago";

/**
 * Sincroniza um pedido pago via Mercado Pago consultando a API oficial —
 * nunca o corpo do webhook (o webhook só localiza o pedido; o status
 * real é reconsultado aqui, como nos demais gateways).
 *
 * Como preferência ≠ pagamento no Mercado Pago, a sincronização busca
 * os pagamentos pelo external_reference (código do pedido). Se houver
 * MAIS de uma tentativa (ex.: cartão recusado e depois Pix aprovado),
 * vale a regra: aprovado vence — qualquer pagamento `approved` confirma
 * a venda; as recusas isoladas não cancelam nada.
 *
 * Máquina de estados (status do pagamento no Mercado Pago):
 *  - approved                 -> confirma a venda UMA vez (ledger +
 *                                Telegram), com a taxa real calculada
 *                                de transaction_amount − net_received.
 *  - refunded / charged_back  -> após pago, reembolso/estorno; antes de
 *                                pagar, só ignora.
 *  - cancelled                -> pagamento FAILED, pedido CANCELLED,
 *                                devolve estoque e cupom.
 *  - rejected                 -> tentativa recusada: NÃO cancela (o
 *                                cliente pode tentar de novo pelo link
 *                                da página de sucesso); só registra.
 *  - pending / in_process / in_mediation / authorized -> em andamento.
 */
export async function syncMercadopagoOrderPayment(
  orderId: number,
): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: true },
  });
  if (!order) return "pedido inexistente";
  const payment = order.payments[0];
  if (!payment || payment.provider !== "MERCADOPAGO") {
    return "pagamento nao e Mercado Pago";
  }

  let remote: MercadopagoPayment | null = null;
  if (payment.providerChargeId) {
    remote = await getMercadopagoPayment(payment.providerChargeId);
  } else {
    const found = await searchMercadopagoPaymentsByReference(order.code);
    // Aprovado vence: se alguma tentativa foi aprovada, é ela que vale.
    remote =
      found.find((p) => p.status === "approved") ?? found[0] ?? null;
    if (remote) {
      await db.payment.update({
        where: { id: payment.id },
        data: { providerChargeId: String(remote.id) },
      });
    }
  }
  if (!remote) return "aguardando pagamento no Mercado Pago";

  const status = String(remote.status || "");

  if (status === "approved") {
    if (payment.status === "PAID") return "ja pago";
    await markOrderPaid(order, payment, {
      providerLabel: "Mercado Pago",
      methodLabel: "Mercado Pago",
      feeCents: mercadopagoFeeCents(remote),
    });
    return "pagamento confirmado";
  }

  if (status === "refunded" || status === "charged_back") {
    if (payment.status === "PAID") {
      await markOrderRefunded(order, payment, "Mercado Pago");
      return "reembolso confirmado";
    }
    return "reembolso antes da confirmacao (ignorado)";
  }

  if (status === "cancelled") {
    if (payment.status === "PENDING") {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      await db.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });
      await restoreStockAndCoupon(order.id);
      return "pagamento cancelado";
    }
    return "ja encerrado";
  }

  if (status === "rejected") {
    return `pagamento recusado (${remote.status_detail || "sem detalhe"}) — aguardando nova tentativa`;
  }

  return `em processamento (${status || "desconhecido"})`;
}
