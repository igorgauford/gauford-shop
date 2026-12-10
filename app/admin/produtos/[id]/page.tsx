import { notFound } from "next/navigation";

import AccessDenied from "@/components/admin/AccessDenied";
import ProductForm from "@/components/admin/ProductForm";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { aviso?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "PRODUTOS")) return <AccessDenied />;

  const id = Number(params.id);
  const [product, suppliers, categories, history] = await Promise.all([
    db.marketplaceProduct.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    db.supplier.findMany({ orderBy: { name: "asc" } }),
    db.category.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.priceHistory.findMany({
      where: { productId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);
  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Editar produto</h1>
      {searchParams.aviso === "importado" && (
        <p className="mb-4 rounded bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Produto importado por link como rascunho. Complete título, custo,
          frete e preço de venda e mude a situação para Ativo para publicar.
        </p>
      )}
      {searchParams.aviso === "duplicado" && (
        <p className="mb-4 rounded bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Este link já estava cadastrado — você foi trazido ao produto
          existente.
        </p>
      )}
      <ProductForm product={product} suppliers={suppliers} categories={categories} images={product.images} />

      <div className="mt-6 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">Histórico de preços</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Sem registros ainda.</p>
        ) : (
          <ul className="divide-y text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap gap-x-4 py-2">
                <span>{h.createdAt.toLocaleString("pt-BR")}</span>
                <span className="text-slate-500">
                  Custo {(h.costCents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ·
                  Venda {(h.salePriceCents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
                <span className="text-slate-400">{h.reason}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-400">
          Última conferência:{" "}
          {product.lastCheckedAt
            ? product.lastCheckedAt.toLocaleString("pt-BR")
            : "nunca"}
        </p>
      </div>
    </div>
  );
}
