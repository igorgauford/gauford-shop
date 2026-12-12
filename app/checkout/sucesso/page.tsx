import Link from "next/link";
import { notFound } from "next/navigation";

import PurchaseConversion from "@/components/marketing/PurchaseConversion";
import ShopHeader from "@/components/shop/ShopHeader";
import { ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { syncOrderPayment } from "@/lib/payment/sync";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: { pedido?: string };
}) {
  const code = String(searchParams.pedido || "");
  let order = await db.order.findUnique({
    where: { code },
    include: { payments: true, items: true },
  });
  if (!order) notFound();

  // Atualiza a situação direto no PagBank ao abrir a página (melhor esforço).
  const payment = order.payments[0];
  if (payment && payment.status === "PENDING" && payment.providerOrderId) {
    try {
      await syncOrderPayment(order.id);
      order = await db.order.findUnique({
        where: { code },
        include: { payments: true, items: true },
      });
    } catch {
      // Mantém os dados locais se o PagBank não responder.
    }
  }
  if (!order) notFound();
  const pay = order.payments[0];
  const paid = pay?.status === "PAID";

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <PurchaseConversion orderCode={order.code} totalCents={order.totalCents} paid={paid} />
      <ShopHeader active="pedidos" />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">
          {paid ? "Pagamento confirmado! 🎉" : "Pedido criado!"}
        </h1>
        <p className="mt-2 text-slate-300">
          Pedido <span className="font-semibold text-white">{order.code}</span>{" "}
          · {ORDER_STATUS_LABEL[order.status] || order.status}
        </p>

        <div className="mt-6 rounded-xl bg-white p-6 text-slate-900 shadow">
          <ul className="divide-y text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between py-2">
                <span>
                  {i.title} × {i.quantity}
                </span>
                <span>{brl(i.unitPriceCents * i.quantity)}</span>
              </li>
            ))}
          </ul>
          {order.discountCents > 0 && (
            <p className="mt-2 text-sm text-green-700">
              Desconto: −{brl(order.discountCents)}
              {order.couponCode ? ` (cupom ${order.couponCode})` : ""}
            </p>
          )}
          <p className="mt-2 flex justify-between border-t pt-2 font-bold">
            <span>Total</span>
            <span>{brl(order.totalCents)}</span>
          </p>

          {!paid && pay?.pixCopyPaste && (
            <div className="mt-5">
              <p className="font-semibold">Pague com Pix para confirmar:</p>
              {pay.pixQrImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pay.pixQrImageUrl}
                  alt="QR Code do Pix"
                  className="mx-auto mt-3 h-56 w-56"
                />
              )}
              <p className="mt-3 break-all rounded bg-slate-100 p-3 text-xs">
                {pay.pixCopyPaste}
              </p>
              {pay.expiresAt && (
                <p className="mt-2 text-sm text-slate-500">
                  Válido até {pay.expiresAt.toLocaleString("pt-BR")}. Depois
                  do pagamento, esta página mostra a confirmação ao ser
                  recarregada.
                </p>
              )}
            </div>
          )}
          {!paid && pay?.provider === "NUPAY" && pay?.status === "AUTHORIZED" && (
            <p className="mt-4 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Pagamento autorizado no Nubank e em processamento. Assim que a
              NuPay concluir, esta página mostra a confirmação.
            </p>
          )}
          {!paid &&
            pay?.provider === "NUPAY" &&
            pay?.status === "PENDING" &&
            pay?.redirectUrl && (
              <div className="mt-5">
                <p className="font-semibold">
                  Falta aprovar no app do Nubank:
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Toque no botão para abrir o Nubank e aprovar o pagamento
                  com saldo ou crédito. Sem a aprovação, o pedido não é
                  confirmado.
                </p>
                <a
                  href={pay.redirectUrl}
                  className="mt-3 inline-block rounded bg-[#820ad1] px-4 py-2 font-semibold text-white"
                >
                  Abrir o app do Nubank
                </a>
                {pay.expiresAt && (
                  <p className="mt-2 text-sm text-slate-500">
                    A sessão expira em{" "}
                    {pay.expiresAt.toLocaleString("pt-BR")}. Depois de
                    aprovar, recarregue esta página para ver a confirmação.
                  </p>
                )}
              </div>
            )}
          {order.status === "CANCELLED" && pay?.provider === "NUPAY" && (
            <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              O pagamento no NuPay foi cancelado ou expirou, e este pedido
              foi cancelado. Você pode refazer a compra escolhendo outra
              forma de pagamento.
            </p>
          )}
          {!paid &&
            pay?.provider === "NOWPAYMENTS" &&
            pay?.status === "PENDING" &&
            pay?.redirectUrl && (
              <div className="mt-5">
                <p className="font-semibold">
                  Falta pagar com criptomoedas:
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Toque no botão para abrir a página segura da NOWPayments,
                  escolher a moeda (Bitcoin, USDT, USDC e outras) e pagar da
                  sua carteira ou exchange. A confirmação leva alguns
                  minutos (tempo da rede) — depois é só recarregar esta
                  página.
                </p>
                <a
                  href={pay.redirectUrl}
                  className="mt-3 inline-block rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
                >
                  Pagar com criptomoedas
                </a>
                {pay.expiresAt && (
                  <p className="mt-2 text-sm text-slate-500">
                    Você pode pagar até{" "}
                    {pay.expiresAt.toLocaleString("pt-BR")}.
                  </p>
                )}
              </div>
            )}
          {order.status === "CANCELLED" && pay?.provider === "NOWPAYMENTS" && (
            <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              O pagamento em criptomoedas não foi concluído (expirou ou
              falhou), e este pedido foi cancelado. Você pode refazer a
              compra escolhendo outra forma de pagamento.
            </p>
          )}
          {!paid &&
            pay?.provider === "MERCADOPAGO" &&
            pay?.status === "PENDING" &&
            pay?.redirectUrl && (
              <div className="mt-5">
                <p className="font-semibold">
                  Falta pagar no Mercado Pago:
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Toque no botão para abrir a página segura do Mercado Pago
                  e pagar com Pix, cartão de crédito ou boleto. Depois da
                  aprovação, é só recarregar esta página.
                </p>
                <a
                  href={pay.redirectUrl}
                  className="mt-3 inline-block rounded bg-[#00b1ea] px-4 py-2 font-semibold text-white"
                >
                  Pagar com Mercado Pago
                </a>
              </div>
            )}
          {order.status === "CANCELLED" && pay?.provider === "MERCADOPAGO" && (
            <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              O pagamento no Mercado Pago foi cancelado, e este pedido foi
              cancelado. Você pode refazer a compra escolhendo outra forma
              de pagamento.
            </p>
          )}
          {paid && (
            <p className="mt-4 rounded bg-green-50 px-3 py-2 text-sm text-green-700">
              Recebemos seu pagamento. Seu pedido entrou em processamento e o
              rastreio aparece em Meus pedidos assim que for despachado.
            </p>
          )}
        </div>

        <div className="mt-5 flex gap-3">
          <Link
            href="/meus-pedidos"
            className="rounded bg-amber-500 px-4 py-2 font-semibold text-[#0b1f3a]"
          >
            Acompanhar em Meus pedidos
          </Link>
          <Link
            href="/loja"
            className="rounded bg-white/10 px-4 py-2 font-semibold text-white"
          >
            Continuar comprando
          </Link>
        </div>
      </main>
    </div>
  );
}
