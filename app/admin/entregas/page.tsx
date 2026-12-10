import Link from "next/link";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function DeliveriesPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "ENTREGAS")) return <AccessDenied />;

  const [awaitingShipment, shipped] = await Promise.all([
    db.order.findMany({
      where: { status: "SUPPLIER_ORDERED" },
      orderBy: { updatedAt: "asc" },
      take: 50,
    }),
    db.order.findMany({
      where: { status: { in: ["SHIPPED", "DELIVERED"] } },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Entregas e rastreamento
      </h1>

      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">
          Aguardando envio ({awaitingShipment.length})
        </h2>
        {awaitingShipment.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum pedido comprado no fornecedor aguardando envio.
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {awaitingShipment.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 py-2">
                <Link
                  href={`/admin/pedidos/${o.id}`}
                  className="font-medium text-amber-700 underline"
                >
                  {o.code}
                </Link>
                <span>{o.customerName}</span>
                <span className="text-slate-500">
                  comprado no fornecedor em{" "}
                  {o.updatedAt.toLocaleDateString("pt-BR")} — abrir o pedido
                  para registrar o rastreio
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow">
        <h2 className="px-5 pt-4 font-semibold text-[#0b1f3a]">
          Enviados e entregues
        </h2>
        {shipped.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Nenhum envio ainda.</p>
        ) : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2">Pedido</th>
                <th className="px-4 py-2">Cliente</th>
                <th className="px-4 py-2">Transportadora</th>
                <th className="px-4 py-2">Rastreio</th>
                <th className="px-4 py-2">Situação</th>
                <th className="px-4 py-2">Pedido</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shipped.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-2">
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="font-medium text-amber-700 underline"
                    >
                      {o.code}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{o.customerName}</td>
                  <td className="px-4 py-2">{o.carrier || "—"}</td>
                  <td className="px-4 py-2 font-medium">{o.trackingCode || "—"}</td>
                  <td className="px-4 py-2">{o.trackingStatus || "—"}</td>
                  <td className="px-4 py-2">
                    {ORDER_STATUS_LABEL[o.status] || o.status}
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
