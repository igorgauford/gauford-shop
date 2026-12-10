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

const TRACK_STEPS = [
  "Aguardando pagamento",
  "Pagamento autorizado",
  "Separando",
  "Enviado",
  "Entregue",
] as const;

function trackStepIndex(status: string): number {
  switch (status) {
    case "PENDING_PAYMENT":
      return 0;
    case "PAID":
    case "NEEDS_REVIEW":
      return 1;
    case "SUPPLIER_PENDING":
      return 2;
    case "SUPPLIER_ORDERED":
      return 2;
    case "SHIPPED":
      return 3;
    case "DELIVERED":
      return 4;
    default:
      return 0;
  }
}

function isCorreios(carrier: string | null): boolean {
  return (carrier || "").toLowerCase().includes("correios");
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
                {o.status === "CANCELLED" || o.status === "REFUNDED" ? (
                  <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                    {o.status === "CANCELLED"
                      ? "Este pedido foi cancelado."
                      : "Este pedido foi reembolsado."}
                  </p>
                ) : (
                  <ol className="mt-4 flex flex-wrap items-center gap-y-2">
                    {TRACK_STEPS.map((label, i) => {
                      const current = trackStepIndex(o.status);
                      const done = i < current || o.status === "DELIVERED";
                      const active = i === current && o.status !== "DELIVERED";
                      return (
                        <li key={label} className="flex items-center">
                          <span
                            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              done
                                ? "bg-emerald-100 text-emerald-800"
                                : active
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {done ? "✓" : active ? "●" : "○"} {label}
                          </span>
                          {i < TRACK_STEPS.length - 1 && (
                            <span className="mx-1 h-px w-3 bg-slate-300" />
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
                <p className="mt-3 text-sm text-slate-500">
                  Entrega: {o.addressStreet}, {o.addressNumber}
                  {o.addressExtra ? ` — ${o.addressExtra}` : ""} ·{" "}
                  {o.addressCity}/{o.addressState} · CEP {o.addressZip}
                </p>
                {o.trackingCode ? (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                    <p className="text-slate-600">
                      Transportadora:{" "}
                      <span className="font-medium">{o.carrier || "—"}</span>
                      {o.trackingStatus ? (
                        <>
                          {" "}· Situação:{" "}
                          <span className="font-medium">{o.trackingStatus}</span>
                        </>
                      ) : null}
                    </p>
                    <p className="mt-1">
                      Código de rastreio:{" "}
                      <span className="rounded bg-white px-2 py-0.5 font-mono font-bold tracking-wide text-[#0b1f3a] ring-1 ring-slate-200">
                        {o.trackingCode}
                      </span>
                    </p>
                    {isCorreios(o.carrier) ? (
                      <a
                        href="https://www.correios.com.br/enviar/rastreamento"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block rounded bg-amber-500 px-3 py-1.5 font-bold text-[#0b1f3a]"
                      >
                        Rastrear nos Correios
                      </a>
                    ) : (
                      <p className="mt-2 text-slate-500">
                        Para acompanhar, use o código acima no site ou no app
                        da transportadora {o.carrier || ""}. A situação também é
                        atualizada aqui nesta página.
                      </p>
                    )}
                  </div>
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
