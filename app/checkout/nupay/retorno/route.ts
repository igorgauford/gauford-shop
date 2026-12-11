import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { syncOrderPayment } from "@/lib/payment/sync";

/**
 * Retorno do app do Nubank para o checkout NuPay.
 *
 * A NuPay redireciona o comprador para cá com `sessionId` (e
 * `approvalCode` quando aprovou, ou `state=canceled|expired`). Os
 * parâmetros NUNCA são confiados: eles só localizam o pedido — a situação
 * real é reconsultada na API da NuPay por syncOrderPayment (que cria o
 * pagamento a partir da sessão aprovada, uma única vez) antes de mostrar
 * o resultado. Daqui, o cliente segue para a página do pedido.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId") || "";
  // Atrás do proxy (Render/Cloudflare), a origem interna da requisição é
  // localhost — a base pública vem dos cabeçalhos de encaminhamento.
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const base = host ? `${proto}://${host}` : url.origin;

  if (!sessionId) {
    return NextResponse.redirect(`${base}/loja`);
  }

  const payment = await db.payment.findFirst({
    where: { provider: "NUPAY", providerOrderId: sessionId },
    include: { order: { select: { code: true } } },
  });
  if (!payment) {
    return NextResponse.redirect(`${base}/loja`);
  }

  try {
    await syncOrderPayment(payment.orderId);
  } catch {
    // Melhor esforço: a página do pedido tenta sincronizar de novo e o
    // webhook/cron cobrem qualquer atraso.
  }

  return NextResponse.redirect(
    `${base}/checkout/sucesso?pedido=${payment.order.code}`,
  );
}
