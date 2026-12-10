import Link from "next/link";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { setProductStatus } from "@/lib/catalog/actions";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Ativo",
  PAUSED: "Pausado",
  OUT_OF_STOCK: "Sem estoque",
  ARCHIVED: "Arquivado",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { status?: string; supplier?: string; q?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "PRODUTOS")) return <AccessDenied />;

  const suppliers = await db.supplier.findMany({ orderBy: { name: "asc" } });
  const products = await db.marketplaceProduct.findMany({
    where: {
      ...(searchParams.status ? { status: searchParams.status as never } : {}),
      ...(searchParams.supplier
        ? { supplierId: Number(searchParams.supplier) }
        : {}),
      ...(searchParams.q
        ? { title: { contains: searchParams.q, mode: "insensitive" as const } }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { supplier: true, categoryRef: true },
  });

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-2xl font-bold text-[#0b1f3a]">Produtos</h1>
        <Link
          href="/admin/produtos/novo"
          className="ml-auto rounded bg-amber-500 px-4 py-2 font-semibold text-[#0b1f3a] hover:bg-amber-400"
        >
          + Novo produto
        </Link>
      </div>

      <form method="get" className="mb-4 flex flex-wrap gap-2 text-sm">
        <input
          name="q"
          defaultValue={searchParams.q || ""}
          placeholder="Buscar por nome…"
          className="rounded border border-slate-300 px-3 py-2"
        />
        <select
          name="status"
          defaultValue={searchParams.status || ""}
          className="rounded border border-slate-300 px-3 py-2"
        >
          <option value="">Todas as situações</option>
          {Object.entries(STATUS_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          name="supplier"
          defaultValue={searchParams.supplier || ""}
          className="rounded border border-slate-300 px-3 py-2"
        >
          <option value="">Todos os fornecedores</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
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

      <div className="overflow-x-auto rounded-xl bg-white shadow">
        {products.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Nenhum produto cadastrado ainda. Clique em “+ Novo produto” para
            cadastrar o primeiro.
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2">Produto</th>
                <th className="px-4 py-2">Fornecedor</th>
                <th className="px-4 py-2">Custo</th>
                <th className="px-4 py-2">Venda</th>
                <th className="px-4 py-2">Margem</th>
                <th className="px-4 py-2">Score</th>
                <th className="px-4 py-2">Situação</th>
                <th className="px-4 py-2">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((p) => {
                const profit = p.salePriceCents - p.costCents - p.shippingCents;
                const margin =
                  p.salePriceCents > 0
                    ? ((profit / p.salePriceCents) * 100).toFixed(1).replace(".", ",")
                    : "0.0";
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.sku}
                        {p.categoryRef ? ` · ${p.categoryRef.name}` : ""}
                        {p.featured ? " · destaque" : ""}
                      </p>
                    </td>
                    <td className="px-4 py-2">{p.supplier.name}</td>
                    <td className="px-4 py-2">
                      {brl(p.costCents + p.shippingCents)}
                    </td>
                    <td className="px-4 py-2">{brl(p.salePriceCents)}</td>
                    <td
                      className={`px-4 py-2 font-medium ${
                        profit < 0 ? "text-red-600" : "text-green-700"
                      }`}
                    >
                      {brl(profit)} ({margin}%)
                    </td>
                    <td className="px-4 py-2">
                      {p.score == null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span
                          title={p.scoreClass || ""}
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            p.score >= 75
                              ? "bg-emerald-100 text-emerald-800"
                              : p.score >= 55
                                ? "bg-green-100 text-green-700"
                                : p.score >= 35
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-red-100 text-red-700"
                          }`}
                        >
                          {p.score}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2">{STATUS_LABEL[p.status]}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/produtos/${p.id}`}
                          className="text-amber-700 underline"
                        >
                          Editar
                        </Link>
                        {p.status !== "ACTIVE" ? (
                          <form action={setProductStatus}>
                            <input type="hidden" name="id" value={p.id} />
                            <input type="hidden" name="status" value="ACTIVE" />
                            <button type="submit" className="text-green-700 underline">
                              Publicar
                            </button>
                          </form>
                        ) : (
                          <form action={setProductStatus}>
                            <input type="hidden" name="id" value={p.id} />
                            <input type="hidden" name="status" value="PAUSED" />
                            <button type="submit" className="text-slate-600 underline">
                              Pausar
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
