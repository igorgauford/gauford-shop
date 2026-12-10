import Link from "next/link";
import { redirect } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import { getValidCustomerSession, ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function MeusPedidosPage() {
  const session = await getValidCustomerSession();
  if (!session) redirect("/minha-conta");

  const orders = await db.order.findMany({
    where: {
      OR: [
        { customerId: session.customerId },
        { customerId: null, customerEmail: session.email },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: { items: true },
    take: 50,
  });

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="pedidos" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Meus pedidos</h1>

        {orders.length === 0 ? (
          <div className="mt-8 rounded-xl bg-white/5 p-6 text-slate-300">
            <p>Você ainda não tem pedidos na loja.</p>
            <Link
              href="/loja"
              className="mt-3 inline-block rounded bg-amber-500 px-4 py-2 font-semibold text-[#0b1f3a]"
            >
              Ver produtos da loja
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((o) => (
              <div
                key={o.id}
                className="rounded-xl bg-white p-5 text-slate-900 shadow"
              >
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <p className="font-bold">{o.code}</p>
                  <p className="text-sm text-slate-500">
                    {o.createdAt.toLocaleDateString("pt-BR")}
                  </p>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    {ORDER_STATUS_LABEL[o.status] || o.status}
                  </span>
                  <p className="ml-auto font-bold">{brl(o.totalCents)}</p>
                </div>
                <ul className="mt-3 divide-y text-sm">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between py-1.5">
                      <span>
                        {i.title} × {i.quantity}
                      </span>
                      <span className="text-slate-500">
                        {brl(i.unitPriceCents * i.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                {o.discountCents > 0 && (
                  <p className="mt-2 text-sm text-green-700">
                    Desconto aplicado: −{brl(o.discountCents)}
                    {o.couponCode ? ` (cupom ${o.couponCode})` : ""}
                  </p>
                )}
                {o.trackingCode ? (
                  <p className="mt-2 text-sm text-slate-600">
                    Rastreio: <span className="font-medium">{o.trackingCode}</span>
                    {o.carrier ? ` · ${o.carrier}` : ""}
                    {o.trackingStatus ? ` · ${o.trackingStatus}` : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">
                    O código de rastreio aparece aqui assim que o pedido é
                    despachado.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
