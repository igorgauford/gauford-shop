import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { syncOrderPayment } from "@/lib/payment/sync";

/**
 * Webhook do PagBank para os pedidos do marketplace.
 *
 * Autenticidade: (1) se PAGSEGURO_CALLBACK_QUERY_TOKEN estiver configurado,
 * a notificação precisa trazer o ?auth correspondente; (2) o corpo NUNCA é
 * confiado — a situação real é reconsultada na API do PagBank por
 * syncOrderPayment antes de qualquer mudança de estado.
 */
export async function POST(request: Request) {
  const expectedToken = (process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN || "").trim();
  if (expectedToken) {
    const url = new URL(request.url);
    if (url.searchParams.get("auth") !== expectedToken) {
      return NextResponse.json({ message: "unauthorized" }, { status: 401 });
    }
  }

  let body: { id?: string; reference_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "invalid body" }, { status: 400 });
  }

  let payment = null;
  if (body.id) {
    payment = await db.payment.findFirst({
      where: { providerOrderId: body.id },
    });
  }
  if (!payment && body.reference_id) {
    payment = await db.payment.findUnique({
      where: { referenceId: body.reference_id },
    });
  }
  if (!payment) {
    // Notificação de outro fluxo (ex.: Coins) ou desconhecida: ignora.
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const result = await syncOrderPayment(payment.orderId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("marketplace webhook sync error", error);
    // 500 faz o PagBank tentar de novo; a sincronização é idempotente.
    return NextResponse.json({ message: "sync failed" }, { status: 500 });
  }
}
