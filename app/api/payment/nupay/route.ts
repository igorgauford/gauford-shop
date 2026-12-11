import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { syncOrderPayment } from "@/lib/payment/sync";

/**
 * Webhook do NuPay para os pedidos do marketplace.
 *
 * A NuPay envia três tipos de notificação para as callbackUrls que
 * registramos: sessão de pagamento ({ sessionId, reference } — sem
 * assinatura), pagamento ({ pspReferenceId, referenceId }) e estorno
 * ({ refundId, pspReferenceId }). Autenticidade: (1) quando há token
 * configurado (NUPAY_CALLBACK_TOKEN ou o mesmo token do PagBank), a
 * notificação precisa trazer o ?auth correspondente; (2) o corpo NUNCA é
 * confiado — ele só localiza o pedido; a situação real é reconsultada na
 * API da NuPay por syncOrderPayment antes de qualquer mudança de estado.
 * Uma notificação forjada, no pior caso, dispara uma reconsulta.
 */
export async function POST(request: Request) {
  const expectedToken = (
    process.env.NUPAY_CALLBACK_TOKEN ||
    process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN ||
    ""
  ).trim();
  if (expectedToken) {
    const url = new URL(request.url);
    if (url.searchParams.get("auth") !== expectedToken) {
      return NextResponse.json({ message: "unauthorized" }, { status: 401 });
    }
  }

  let body: {
    sessionId?: string;
    reference?: string;
    pspReferenceId?: string;
    referenceId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "invalid body" }, { status: 400 });
  }

  let payment = null;
  if (body.pspReferenceId) {
    payment = await db.payment.findFirst({
      where: { provider: "NUPAY", providerChargeId: body.pspReferenceId },
    });
  }
  if (!payment && body.sessionId) {
    payment = await db.payment.findFirst({
      where: { provider: "NUPAY", providerOrderId: body.sessionId },
    });
  }
  if (!payment && (body.referenceId || body.reference)) {
    payment = await db.payment.findUnique({
      where: { referenceId: body.referenceId || body.reference },
    });
  }
  if (!payment || payment.provider !== "NUPAY") {
    // Notificação de outro fluxo ou desconhecida: ignora.
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const result = await syncOrderPayment(payment.orderId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("nupay webhook sync error", error);
    // 500 faz a NuPay tentar de novo; a sincronização é idempotente.
    return NextResponse.json({ message: "sync failed" }, { status: 500 });
  }
}
