import Link from "next/link";

import { getAdminSession } from "@/lib/auth";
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

export default async function AdminDashboardPage() {
  const session = getAdminSession();
  const showFinancial = can(session?.role, "FINANCEIRO");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    suppliersActive,
    productsActive,
    awaitingProcessing,
    recentOrders,
    integrationAlerts,
    stockAlerts,
    topProducts,
    monthLedger,
    pipeline,
  ] = await Promise.all([
    db.supplier.count({ where: { active: true } }),
    db.marketplaceProduct.count({ where: { status: "ACTIVE" } }),
    db.order.count({
      where: { status: { in: ["PAID", "SUPPLIER_PENDING", "NEEDS_REVIEW"] } },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        code: true,
        customerName: true,
        totalCents: true,
        status: true,
        createdAt: true,
      },
    }),
    db.supplier.findMany({
      where: {
        OR: [
          { lastError: { not: null } },
          {
            active: true,
            integrationMode: { in: ["API_CATALOG", "API_FULL"] },
            lastSyncAt: null,
          },
        ],
      },
      select: { id: true, name: true, lastError: true, integrationMode: true },
      take: 5,
    }),
    db.marketplaceProduct.findMany({
      where: { status: "ACTIVE", stock: { lte: 0 } },
      select: { id: true, title: true, sku: true },
      take: 5,
    }),
    db.orderItem.groupBy({
      by: ["title"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    showFinancial
      ? db.ledgerEntry.findMany({
          where: { realized: true, createdAt: { gte: monthStart } },
          select: { type: true, amountCents: true },
        })
      : Promise.resolve([]),
    getOrderPipeline(),
  ]);

  const revenueMonth = monthLedger
    .filter((e) => e.type === "SALE")
    .reduce((acc, e) => acc + e.amountCents, 0);
  const netMonth = monthLedger.reduce((acc, e) => acc + e.amountCents, 0);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {showFinancial && (
          <>
            <div className="rounded-xl bg-white p-4 shadow">
              <p className="text-2xl font-bold text-[#0b1f3a]">
                {brl(revenueMonth)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Faturamento do mês (realizado)
              </p>
            </div>
            <div className="rounded-xl bg-white p-4 shadow">
              <p className="text-2xl font-bold text-[#0b1f3a]">
                {brl(netMonth)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Lucro líquido do mês (livro)
              </p>
            </div>
          </>
        )}
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">
            {awaitingProcessing}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Pedidos aguardando processamento
          </p>
        </div>
        {(pipeline.alerts > 0 || pipeline.stuck > 0) && (
          <Link
            href="/admin/pedidos"
            className="block rounded-xl bg-red-50 p-4 shadow ring-1 ring-red-200 transition hover:bg-red-100"
          >
            <p className="text-2xl font-bold text-red-700">
              {pipeline.alerts + pipeline.stuck}
            </p>
            <p className="mt-1 text-sm font-medium text-red-700">
              Pedidos pagos precisam de atenção na linha de processamento
              {pipeline.alerts > 0 ? ` (${pipeline.alerts} com alerta` : ""}
              {pipeline.stuck > 0
                ? `${pipeline.alerts > 0 ? ", " : " ("}${pipeline.stuck} parados há +48h)`
                : pipeline.alerts > 0
                  ? ")"
                  : ""}
            </p>
          </Link>
        )}
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{suppliersActive}</p>
          <p className="mt-1 text-sm text-slate-500">Fornecedores ativos</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{productsActive}</p>
          <p className="mt-1 text-sm text-slate-500">Produtos ativos</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Pedidos recentes</h2>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum pedido do marketplace ainda.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex justify-between py-2">
                  <span>
                    <span className="font-medium">{o.code}</span> —{" "}
                    {o.customerName}
                  </span>
                  <span className="text-slate-500">
                    {brl(o.totalCents)} · {o.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Produtos mais vendidos
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-slate-500">Sem vendas registradas ainda.</p>
          ) : (
            <ul className="divide-y text-sm">
              {topProducts.map((t) => (
                <li key={t.title} className="flex justify-between py-2">
                  <span>{t.title}</span>
                  <span className="text-slate-500">
                    {t._sum.quantity ?? 0} un.
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Alertas de integração
          </h2>
          {integrationAlerts.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum alerta de integração no momento.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {integrationAlerts.map((s) => (
                <li key={s.id} className="rounded bg-amber-50 px-3 py-2">
                  <span className="font-medium">{s.name}</span>:{" "}
                  {s.lastError
                    ? s.lastError
                    : "integração por API ativa, mas nunca sincronizou."}{" "}
                  <Link
                    href={`/admin/fornecedores/${s.id}`}
                    className="text-amber-700 underline"
                  >
                    Ver fornecedor
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Alertas de estoque</h2>
          {stockAlerts.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum produto ativo sem estoque.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {stockAlerts.map((p) => (
                <li key={p.id} className="rounded bg-red-50 px-3 py-2">
                  <span className="font-medium">{p.title}</span> ({p.sku}) está
                  ativo com estoque zerado.
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
