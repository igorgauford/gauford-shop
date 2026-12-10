import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CustomersAdminPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "CLIENTES")) return <AccessDenied />;

  const customers = await db.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true } } },
    take: 200,
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Clientes</h1>
      <div className="overflow-x-auto rounded-xl bg-white shadow">
        {customers.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Nenhum cliente cadastrado ainda. Os cadastros feitos em Minha conta
            aparecem aqui.
          </p>
        ) : (
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2">Cliente</th>
                <th className="px-4 py-2">Contato</th>
                <th className="px-4 py-2">Pedidos</th>
                <th className="px-4 py-2">Desde</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2 font-medium">{c.name}</td>
                  <td className="px-4 py-2">
                    {c.email}
                    {c.phone ? <span className="text-slate-500"> · {c.phone}</span> : null}
                  </td>
                  <td className="px-4 py-2">{c._count.orders}</td>
                  <td className="px-4 py-2 text-slate-500">
                    {c.createdAt.toLocaleDateString("pt-BR")}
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
