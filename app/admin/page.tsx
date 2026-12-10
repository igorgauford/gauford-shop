import Link from "next/link";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const [suppliersTotal, suppliersActive, productsTotal, ordersTotal] =
    await Promise.all([
      db.supplier.count(),
      db.supplier.count({ where: { active: true } }),
      db.marketplaceProduct.count(),
      db.order.count(),
    ]);

  const cards = [
    { label: "Fornecedores cadastrados", value: suppliersTotal },
    { label: "Fornecedores ativos", value: suppliersActive },
    { label: "Produtos do marketplace", value: productsTotal },
    { label: "Pedidos do marketplace", value: ordersTotal },
  ];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Visão geral</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl bg-white p-4 shadow">
            <p className="text-3xl font-bold text-[#0b1f3a]">{c.value}</p>
            <p className="mt-1 text-sm text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-xl bg-white p-4 shadow">
        <h2 className="mb-2 font-semibold text-[#0b1f3a]">Atalhos</h2>
        <Link
          href="/admin/fornecedores"
          className="text-amber-600 underline hover:text-amber-500"
        >
          Gerenciar fornecedores
        </Link>
        <p className="mt-2 text-sm text-slate-500">
          O catálogo de produtos do marketplace entra na Etapa 2B, e os
          pedidos/pagamentos nas próximas etapas do plano.
        </p>
      </div>
    </div>
  );
}
