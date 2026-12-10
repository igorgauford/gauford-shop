import Link from "next/link";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { getOrderPipeline } from "@/lib/operations/pipeline";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const QUEUE = ["PAID", "SUPPLIER_PENDING", "NEEDS_REVIEW"] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: { status?: string; fila?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "PEDIDOS")) return <AccessDenied />;

  const queueOnly = searchParams.fila === "1";
  const orders = await db.order.findMany({
    where: queueOnly
      ? { status: { in: [...QUEUE] } }
      : searchParams.status
        ? { status: searchParams.status as never }
        : {},
    orderBy: { createdAt: "desc" },
    include: { items: true, supplier: true },
    take: 100,
  });
  const queueCount = await db.order.count({
    where: { status: { in: [...QUEUE] } },
  });
  const pipeline = await getOrderPipeline();
  const SHORT_LABEL: Record<string, string> = {
    pago: "Pago",
    fornecedor: "Fornecedor",
    produto: "Produto",
    custo: "Custo/Frete",
    margem: "Margem",
    compra: "Compra",
    rastreio: "Rastreio",
    entrega: "Entrega",
    lucro: "Lucro",
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-[#0b1f3a]">Pedidos</h1>
        <Link
          href="/admin/pedidos?fila=1"
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            queueOnly
              ? "bg-amber-500 text-[#0b1f3a]"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          Fila de processamento: {queueCount}
        </Link>
        <form method="get" className="ml-auto flex gap-2 text-sm">
          <select
            name="status"
            defaultValue={searchParams.status || ""}
            className="rounded border border-slate-300 px-3 py-2"
          >
            <option value="">Todas as situações</option>
            {Object.entries(ORDER_STATUS_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
          >
            Filtrar
          </button>
        </form>
      </div>

      <section className="mb-6 rounded-xl bg-white p-5 shadow">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold text-[#0b1f3a]">
            Linha de processamento — pedidos pagos
          </h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Em processamento: {pipeline.inProgress}
          </span>
          {pipeline.alerts > 0 && (
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
              Com alerta: {pipeline.alerts}
            </span>
          )}
          {pipeline.stuck > 0 && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Parados há +48h: {pipeline.stuck}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Cada pedido pago é acompanhado até a entrega: fornecedor, produto,
          custo, margem, compra, rastreio, entrega e lucro realizado. Nada
          fica parado sem aparecer aqui.
        </p>
        {pipeline.active.length === 0 ? (
          <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
            Nenhum pedido pago em processamento no momento. Quando uma venda
            for paga, ela entra nesta linha automaticamente.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pipeline.active.map((r) => (
              <li
                key={r.orderId}
                className={`rounded-lg border p-3 ${
                  r.hasAlert
                    ? "border-red-200 bg-red-50/50"
                    : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <Link
                    href={`/admin/pedidos/${r.orderId}`}
                    className="font-bold text-[#0b1f3a] hover:underline"
                  >
                    {r.code}
                  </Link>
                  <span className="text-slate-600">{r.customerName}</span>
                  <span className="font-semibold">{brl(r.totalCents)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      r.stageIndex >= 9
                        ? "bg-emerald-100 text-emerald-800"
                        : r.hasAlert
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    Etapa: {r.stageLabel}
                  </span>
                  {r.stuck && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                      Parado há {r.hoursInStage}h nesta etapa
                    </span>
                  )}
                  {r.realizedProfitCents != null && (
                    <span className="text-xs font-semibold text-emerald-700">
                      Lucro realizado: {brl(r.realizedProfitCents)}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.checkpoints.map((c) => (
                    <span
                      key={c.key}
                      title={c.detail || c.label}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        c.state === "ok"
                          ? "bg-emerald-100 text-emerald-800"
                          : c.state === "alerta"
                            ? "bg-red-100 text-red-700"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {c.state === "ok" ? "✓" : c.state === "alerta" ? "!" : "•"}{" "}
                      {SHORT_LABEL[c.key] || c.label}
                    </span>
                  ))}
                </div>
                {r.problems.length > 0 && (
                  <ul className="mt-2 list-inside list-disc text-xs text-red-700">
                    {r.problems.map((prob, i) => (
                      <li key={i}>{prob}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="overflow-x-auto rounded-xl bg-white shadow">
        {orders.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Nenhum pedido encontrado. Os pedidos da loja aparecem aqui assim
            que forem criados no checkout.
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2">Pedido</th>
                <th className="px-4 py-2">Cliente</th>
                <th className="px-4 py-2">Itens</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Situação</th>
                <th className="px-4 py-2">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="font-medium text-amber-700 underline"
                    >
                      {o.code}
                    </Link>
                    {QUEUE.includes(o.status as (typeof QUEUE)[number]) && (
                      <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        processar
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    {o.customerName}
                    <span className="block text-xs text-slate-400">
                      {o.customerEmail}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {o.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}
                  </td>
                  <td className="px-4 py-2">{brl(o.totalCents)}</td>
                  <td className="px-4 py-2">
                    {ORDER_STATUS_LABEL[o.status] || o.status}
                  </td>
                  <td className="px-4 py-2 text-slate-500">
                    {o.createdAt.toLocaleDateString("pt-BR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
