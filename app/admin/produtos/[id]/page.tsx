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
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">
          Pontuação de oportunidade
        </h2>
        {product.score == null ? (
          <p className="text-sm text-slate-500">
            Este produto ainda não foi pontuado. A rotina da Automação
            Inteligente calcula a pontuação de todos os produtos a cada
            execução (de hora em hora).
          </p>
        ) : (
          (() => {
            const detail = (product.scoreDetail ?? {}) as {
              factors?: Record<string, number>;
              eligible?: boolean;
              reasons?: string[];
              marginUsedPercent?: number | null;
            };
            const factors = detail.factors ?? {};
            const maxes: Record<string, number> = {
              margem: 25,
              procura: 20,
              disponibilidade: 15,
              prazo: 10,
              fornecedor: 15,
              historico: 5,
              informacao: 10,
            };
            const labels: Record<string, string> = {
              margem: "Margem possível",
              procura: "Procura",
              disponibilidade: "Disponibilidade",
              prazo: "Prazo de entrega",
              fornecedor: "Fornecedor",
              historico: "Histórico de preço",
              informacao: "Qualidade das informações",
            };
            const cls = product.scoreClass || "";
            return (
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-3xl font-bold text-[#0b1f3a]">
                    {product.score}
                    <span className="text-base text-slate-400">/100</span>
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      cls.startsWith("Excelente")
                        ? "bg-emerald-100 text-emerald-800"
                        : cls.startsWith("Boa")
                          ? "bg-green-100 text-green-700"
                          : cls.startsWith("Oportunidade")
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                    }`}
                  >
                    {cls}
                  </span>
                  <span className="text-sm text-slate-500">
                    {detail.eligible
                      ? "Elegível para publicação automática (se o modo AUTO estiver ligado)"
                      : "Não elegível para publicação automática"}
                    {product.scoreUpdatedAt
                      ? ` · calculado em ${product.scoreUpdatedAt.toLocaleString("pt-BR")}`
                      : ""}
                  </span>
                </div>
                <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                  {Object.keys(maxes).map((k) => (
                    <div key={k} className="flex items-center gap-2 text-sm">
                      <span className="w-44 text-slate-600">{labels[k]}</span>
                      <span className="h-2 flex-1 rounded bg-slate-100">
                        <span
                          className="block h-2 rounded bg-amber-500"
                          style={{
                            width: `${Math.round(((factors[k] ?? 0) / maxes[k]) * 100)}%`,
                          }}
                        />
                      </span>
                      <span className="w-12 text-right font-medium">
                        {factors[k] ?? 0}/{maxes[k]}
                      </span>
                    </div>
                  ))}
                </div>
                {(detail.reasons ?? []).length > 0 && (
                  <ul className="mt-3 list-inside list-disc text-sm text-slate-600">
                    {(detail.reasons ?? []).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })()
        )}
      </div>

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
