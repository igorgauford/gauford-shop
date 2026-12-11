"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type AdminArea } from "@/lib/permissions";
import { refundPagbankCharge } from "@/lib/payment/pagbank";
import {
  cancelNupayPayment,
  createNupayRefund,
  expireNupaySession,
} from "@/lib/payment/nupay";
import { restoreStockAndCoupon, syncOrderPayment } from "@/lib/payment/sync";

function requireArea(area: AdminArea) {
  const session = getAdminSession();
  if (!session || !can(session.role, area)) {
    throw new Error("Acesso negado");
  }
  return session;
}

function backTo(id: number, extra = ""): never {
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${id}`);
  redirect(`/admin/pedidos/${id}${extra}`);
}

/** Admin registrou a compra no fornecedor (processamento assistido). */
export async function markSupplierOrdered(formData: FormData) {
  requireArea("PEDIDOS");
  const id = Number(formData.get("id"));
  const supplierOrderId = String(formData.get("supplierOrderId") || "").trim();
  const order = await db.order.findUnique({ where: { id } });
  if (!order) throw new Error("Pedido inválido");
  await db.order.update({
    where: { id },
    data: { status: "SUPPLIER_ORDERED", supplierOrderId: supplierOrderId || null },
  });
  // A compra no fornecedor aconteceu: custos comprometidos viram realizados.
  await db.ledgerEntry.updateMany({
    where: {
      orderId: id,
      type: { in: ["SUPPLIER_COST", "SHIPPING"] },
      realized: false,
    },
    data: { realized: true },
  });
  backTo(id);
}

export async function markShipped(formData: FormData) {
  requireArea("ENTREGAS");
  const id = Number(formData.get("id"));
  const carrier = String(formData.get("carrier") || "").trim() || null;
  const trackingCode = String(formData.get("trackingCode") || "").trim();
  if (!trackingCode) throw new Error("Informe o código de rastreio");
  await db.order.update({
    where: { id },
    data: { status: "SHIPPED", carrier, trackingCode, trackingStatus: "Postado" },
  });
  backTo(id);
}

export async function markDelivered(formData: FormData) {
  requireArea("ENTREGAS");
  const id = Number(formData.get("id"));
  await db.order.update({
    where: { id },
    data: { status: "DELIVERED", trackingStatus: "Entregue" },
  });
  backTo(id);
}

export async function updateTrackingStatus(formData: FormData) {
  requireArea("ENTREGAS");
  const id = Number(formData.get("id"));
  const trackingStatus = String(formData.get("trackingStatus") || "").trim();
  if (!trackingStatus) throw new Error("Informe a situação do rastreio");
  await db.order.update({ where: { id }, data: { trackingStatus } });
  backTo(id);
}

/** Cancela um pedido ainda não despachado, devolvendo estoque e cupom. */
export async function cancelOrder(formData: FormData) {
  requireArea("PEDIDOS");
  const id = Number(formData.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order) throw new Error("Pedido inválido");
  if (order.status === "SHIPPED" || order.status === "DELIVERED") {
    throw new Error("Pedido já despachado não pode ser cancelado aqui");
  }
  await restoreStockAndCoupon(id);
  await db.order.update({ where: { id }, data: { status: "CANCELLED" } });
  backTo(id);
}

/** Consulta o PagBank e aplica a situação real (mesma função do webhook). */
export async function syncPayment(formData: FormData) {
  requireArea("PEDIDOS");
  const id = Number(formData.get("id"));
  let result = "";
  try {
    result = await syncOrderPayment(id);
  } catch (e) {
    result = `erro: ${e instanceof Error ? e.message : "falha na consulta"}`;
  }
  backTo(id, `?sync=${encodeURIComponent(result)}`);
}

/** Reembolsa/cancela a cobrança no gateway do pagamento (PagBank ou NuPay) e confere o resultado na API. */
export async function refundPayment(formData: FormData) {
  const session = requireArea("FINANCEIRO");
  const id = Number(formData.get("id"));
  const order = await db.order.findUnique({
    where: { id },
    include: { payments: true },
  });
  const payment = order?.payments[0];
  if (!order || !payment) {
    throw new Error("Pagamento inexistente");
  }
  if (payment.provider === "NUPAY") {
    if (payment.providerChargeId && payment.status === "PAID") {
      // Pago: abre o estorno na NuPay; a confirmação vem da reconsulta
      // (sync) quando o estorno concluir (REFUNDED).
      await createNupayRefund(payment.providerChargeId, {
        transactionRefundId: `refund-${order.code}`,
        amountCents: payment.grossCents,
        notes: `Reembolso do pedido ${order.code} pelo painel`,
      });
    } else if (payment.providerChargeId) {
      // Ainda não pago: cancela a cobrança na NuPay.
      await cancelNupayPayment(payment.providerChargeId);
    } else if (payment.providerOrderId) {
      // Só existe a sessão: expira para o cliente não aprovar depois.
      await expireNupaySession(payment.providerOrderId).catch(
        () => undefined,
      );
    } else {
      throw new Error("Pagamento NuPay sem sessão/cobrança");
    }
  } else {
    if (!payment.providerChargeId) {
      throw new Error("Pagamento sem cobrança no PagBank");
    }
    await refundPagbankCharge(payment.providerChargeId, payment.grossCents);
  }
  await db.adminAccessLog.create({
    data: {
      email: session.email,
      path: `/admin/pedidos/${id}`,
      action: `REFUND:${order.code}`,
      success: true,
    },
  });
  // Confirma o reembolso reconsultando o PagBank (fonte da verdade).
  await syncOrderPayment(id).catch(() => undefined);
  backTo(id);
}
