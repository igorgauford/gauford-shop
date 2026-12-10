import Link from "next/link";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";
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
