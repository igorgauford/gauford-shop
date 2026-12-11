import Link from "next/link";

import ShopHeader from "@/components/shop/ShopHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { brl } from "@/components/shop/ProductMiniCard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: { ids?: string | string[] };
}) {
  const all = await db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });

  const idsRaw = Array.isArray(searchParams.ids)
    ? searchParams.ids.join(",")
    : searchParams.ids || "";
  const ids = idsRaw
    .split(",")
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 3);

  const products =
    ids.length > 0
      ? await db.marketplaceProduct.findMany({
          where: { id: { in: ids }, status: "ACTIVE" },
          include: {
            categoryRef: true,
            reviews: { where: { approved: true }, select: { rating: true } },
          },
        })
      : [];
  const ordered = ids
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as typeof products;

  const avg = (p: (typeof products)[number]) =>
    p.reviews.length > 0
      ? (p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length).toFixed(1)
      : "—";

  const row = (
    label: string,
    render: (p: (typeof products)[number]) => React.ReactNode,
  ) => (
    <tr className="border-t border-slate-100">
      <td className="py-3 pr-3 font-medium text-slate-500">{label}</td>
      {ordered.map((p) => (
        <td key={p.id} className="px-3 py-3 align-top">
          {render(p)}
        </td>
      ))}
    </tr>
  );

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="loja" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Comparar produtos</h1>
        <p className="mt-1 text-sm text-slate-300">
          Escolha até 3 produtos e compare preço, prazo, estoque e avaliações
          lado a lado.
        </p>

        <form
          method="get"
          className="mt-5 grid gap-2 rounded-xl bg-white/5 p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {all.length === 0 && (
            <p className="text-sm text-slate-300">
              Nenhum produto disponível para comparar no momento.
            </p>
          )}
          {all.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="ids"
                value={p.id}
                defaultChecked={ids.includes(p.id)}
                className="h-4 w-4"
              />
              <span className="line-clamp-1">{p.title}</span>
            </label>
          ))}
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              className="rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-[#0b1f3a]"
            >
              Comparar selecionados
            </button>
          </div>
        </form>

        {ordered.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-xl bg-white text-slate-900 shadow">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr>
                  <th className="w-36 p-3 text-left" />
                  {ordered.map((p) => (
                    <th key={p.id} className="p-3 text-left align-top">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-28 w-full rounded-lg bg-white object-contain p-1"
                        />
                      ) : (
                        <div className="flex h-28 w-full items-center justify-center rounded-lg bg-slate-200 text-3xl">
                          📦
                        </div>
                      )}
                      <p className="mt-2 font-semibold leading-snug">{p.title}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="px-3">
                {row("Preço", (p) => (
                  <span className="text-base font-bold text-[#0b1f3a]">
                    {brl(p.salePriceCents)}
                  </span>
                ))}
                {row("Categoria", (p) => p.categoryRef?.name || "—")}
                {row("Marca", (p) => p.brand || "—")}
                {row("Prazo de entrega", (p) =>
                  p.estimatedDays != null
                    ? `${p.estimatedDays} dias úteis`
                    : "—",
                )}
                {row("Estoque", (p) =>
                  p.stock == null
                    ? "Sob consulta"
                    : p.stock > 0
                      ? `${p.stock} un.`
                      : "Sem estoque",
                )}
                {row("Avaliação média", (p) =>
                  p.reviews.length > 0
                    ? `★ ${avg(p)} (${p.reviews.length})`
                    : "Sem avaliações",
                )}
                {row("", (p) => (
                  <Link
                    href={`/loja/${p.id}`}
                    className="font-semibold text-amber-600 hover:underline"
                  >
                    Ver produto →
                  </Link>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
