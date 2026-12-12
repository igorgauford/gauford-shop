import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { getMercadopagoPayment } from "@/lib/payment/mercadopago";
import { syncOrderPayment } from "@/lib/payment/sync";

/**
 * Webhook (notificações) do Mercado Pago para os pedidos do marketplace.
 *
 * O Mercado Pago avisa de dois jeitos: POST JSON no formato novo
 * ({ type: "payment", data: { id } }) e o formato IPN clássico por
 * query string (?topic=payment&id=...). Os dois são tratados.
 *
 * O corpo/query NUNCA é confiado: ele só informa o id do pagamento;
 * com esse id a API do Mercado Pago é consultada para descobrir o
 * external_reference (código do pedido) e é syncOrderPayment quem
 * reconsulta o status real antes de qualquer mudança de estado. Um
 * webhook forjado, no máximo, dispara uma reconsulta — não confirma
 * nem cancela nada por conta própria.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  let paymentId: string | null =
    url.searchParams.get("data.id") || url.searchParams.get("id");

  if (!paymentId) {
    try {
      const body = (await request.json()) as {
        type?: string;
        topic?: string;
        data?: { id?: number | string };
      };
      const type = body?.type || body?.topic;
      if (type === "payment" && body?.data?.id) {
        paymentId = String(body.data.id);
      }
    } catch {
      // Sem corpo JSON: segue com o que veio na query (já tratado acima).
    }
  }

  if (!paymentId) {
    // Notificação de outro assunto (merchant_order etc.): ignora.
    return NextResponse.json({ ok: true, ignored: true });
  }

  let remote;
  try {
    remote = await getMercadopagoPayment(paymentId);
  } catch {
    // Pagamento ainda não visível na API: 500 faz o MP tentar de novo.
    return NextResponse.json({ message: "payment lookup failed" }, { status: 500 });
  }

  const reference = String(remote.external_reference || "");
  if (!reference) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const payment = await db.payment.findUnique({
    where: { referenceId: reference },
  });
  if (!payment || payment.provider !== "MERCADOPAGO") {
    // Pagamento de outro fluxo/loja: ignora.
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Grava o id do pagamento: é com ele que a API é reconsultada.
  if (!payment.providerChargeId) {
    await db.payment.update({
      where: { id: payment.id },
      data: { providerChargeId: String(remote.id) },
    });
  }

  try {
    const result = await syncOrderPayment(payment.orderId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("mercadopago webhook sync error", error);
    // 500 faz o Mercado Pago tentar de novo; a sincronização é idempotente.
    return NextResponse.json({ message: "sync failed" }, { status: 500 });
  }
}
