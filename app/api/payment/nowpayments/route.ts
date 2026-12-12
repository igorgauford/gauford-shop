import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { verifyNowpaymentsIpn } from "@/lib/payment/nowpayments";
import { syncOrderPayment } from "@/lib/payment/sync";

/**
 * IPN (webhook) da NOWPayments para os pedidos do marketplace.
 *
 * Autenticidade: a NOWPayments assina cada notificação com HMAC-SHA512
 * (cabeçalho `x-nowpayments-sig`) calculado sobre o JSON de chaves
 * ordenadas com a IPN Secret — sem assinatura válida, 401. Mesmo com
 * assinatura válida, o corpo NUNCA é confiado: ele só localiza o pedido
 * e informa o payment_id; a situação real é reconsultada na API da
 * NOWPayments por syncOrderPayment antes de qualquer mudança de estado.
 */
export async function POST(request: Request) {
  let body: {
    payment_id?: number | string;
    invoice_id?: number | string | null;
    order_id?: string | null;
    payment_status?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "invalid body" }, { status: 400 });
  }

  const signature = request.headers.get("x-nowpayments-sig");
  if (!verifyNowpaymentsIpn(body, signature)) {
    return NextResponse.json({ message: "unauthorized" }, { status: 401 });
  }

  let payment = null;
  if (body.payment_id) {
    payment = await db.payment.findFirst({
      where: {
        provider: "NOWPAYMENTS",
        providerChargeId: String(body.payment_id),
      },
    });
  }
  if (!payment && body.invoice_id) {
    payment = await db.payment.findFirst({
      where: {
        provider: "NOWPAYMENTS",
        providerOrderId: String(body.invoice_id),
      },
    });
  }
  if (!payment && body.order_id) {
    payment = await db.payment.findUnique({
      where: { referenceId: body.order_id },
    });
  }
  if (!payment || payment.provider !== "NOWPAYMENTS") {
    // Notificação de outro fluxo ou desconhecida: ignora.
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Grava o payment_id na primeira notificação: é com ele que a API é
  // reconsultada daqui em diante.
  if (body.payment_id && !payment.providerChargeId) {
    await db.payment.update({
      where: { id: payment.id },
      data: { providerChargeId: String(body.payment_id) },
    });
  }

  try {
    const result = await syncOrderPayment(payment.orderId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("nowpayments ipn sync error", error);
    // 500 faz a NOWPayments tentar de novo; a sincronização é idempotente.
    return NextResponse.json({ message: "sync failed" }, { status: 500 });
  }
}
