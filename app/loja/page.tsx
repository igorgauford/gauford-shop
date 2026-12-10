import Link from "next/link";

import ShopHeader from "@/components/shop/ShopHeader";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function LojaPage({
  searchParams,
}: {
  searchParams: {
    categoria?: string;
    q?: string;
    destaques?: string;
    ofertas?: string;
    vendidos?: string;
    novidades?: string;
  };
}) {
  const categories = await db.category.findMany({
    where: {
      active: true,
      products: { some: { status: "ACTIVE" } },
    },
    orderBy: { name: "asc" },
  });

  // A categoria selecionada é resolvida entre TODAS as categorias ativas,
  // para um menu como "Games" funcionar mesmo antes de ter produtos.
  const allCategories = await db.category.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const selected = searchParams.categoria
    ? allCategories.find((c) => c.slug === searchParams.categoria)
    : undefined;

  let products = await db.marketplaceProduct.findMany({
    where: {
      status: "ACTIVE",
      ...(selected ? { categoryId: selected.id } : {}),
      ...(searchParams.destaques ? { featured: true } : {}),
      ...(searchParams.q
        ? { title: { contains: searchParams.q, mode: "insensitive" as const } }
        : {}),
    },
    orderBy: searchParams.novidades
      ? [{ createdAt: "desc" }]
      : [{ featured: "desc" }, { updatedAt: "desc" }],
    include: {
      categoryRef: true,
      priceHistory: { orderBy: { createdAt: "desc" }, take: 2 },
    },
  });

  // Mais vendidos: ordena pela quantidade vendida (pedidos não cancelados).
  if (searchParams.vendidos) {
    const items = await db.orderItem.findMany({
      select: {
        productId: true,
        quantity: true,
        order: { select: { status: true } },
      },
    });
    const sold = new Map<number, number>();
    for (const it of items) {
      if (it.order.status === "CANCELLED" || it.productId == null) continue;
      sold.set(it.productId, (sold.get(it.productId) || 0) + it.quantity);
    }
    products = [...products].sort(
      (a, b) => (sold.get(b.id) || 0) - (sold.get(a.id) || 0),
    );
  }

  // Ofertas = produtos cujo preco caiu em relacao ao registro anterior.
  const oldPrice = new Map<number, number>();
  if (searchParams.ofertas) {
    products = products.filter((p) => {
      const prev = p.priceHistory[1];
      if (prev && prev.salePriceCents > p.salePriceCents) {
        oldPrice.set(p.id, prev.salePriceCents);
        return true;
      }
      return false;
    });
  }

  const chip = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-amber-500 text-[#0b1f3a]"
        : "bg-white/10 text-white hover:bg-white/20"
    }`;

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="loja" />

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">
          {searchParams.destaques
            ? "Tesouros em destaque"
            : searchParams.ofertas
              ? "Ofertas"
              : searchParams.vendidos
                ? "Mais vendidos"
                : searchParams.novidades
                  ? "Novidades"
                  : selected
                    ? selected.name
                    : "Loja"}
        </h1>

        <form method="get" className="mt-4 flex max-w-md gap-2">
          {searchParams.categoria && (
            <input type="hidden" name="categoria" value={searchParams.categoria} />
          )}
          <input
            name="q"
            defaultValue={searchParams.q || ""}
            placeholder="Buscar produto…"
            className="w-full rounded bg-white/10 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            className="rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-[#0b1f3a]"
          >
            Buscar
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/loja" className={chip(!selected && !searchParams.destaques)}>
            Todos
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/loja?categoria=${c.slug}`}
              className={chip(selected?.id === c.id)}
            >
              {c.name}
            </Link>
          ))}
          <Link href="/loja?destaques=1" className={chip(!!searchParams.destaques)}>
            Tesouros
          </Link>
          <Link href="/loja?ofertas=1" className={chip(!!searchParams.ofertas)}>
            Ofertas
          </Link>
        </div>

        {products.length === 0 ? (
          <p className="mt-10 rounded-xl bg-white/5 p-6 text-slate-300">
            Nenhum produto disponível neste momento. Volte em breve — novos
            produtos estão sendo cadastrados.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/loja/${p.id}`}
                className="group overflow-hidden rounded-xl bg-white text-slate-900 shadow transition-transform hover:-translate-y-0.5"
              >
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="h-40 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center bg-slate-200 text-4xl">
                    📦
                  </div>
                )}
                <div className="p-3">
                  {p.categoryRef && (
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {p.categoryRef.name}
                    </p>
                  )}
                  <p className="mt-0.5 line-clamp-2 min-h-10 font-medium leading-snug">
                    {p.title}
                  </p>
                  {oldPrice.has(p.id) && (
                    <p className="mt-2 text-sm text-slate-400 line-through">
                      {brl(oldPrice.get(p.id)!)}
                    </p>
                  )}
                  <p className="mt-2 text-lg font-bold text-[#0b1f3a]">
                    {brl(p.salePriceCents)}
                  </p>
                  {p.estimatedDays != null && (
                    <p className="text-xs text-slate-500">
                      Entrega estimada: {p.estimatedDays} dia(s)
                    </p>
                  )}
                  {p.stock != null && p.stock <= 3 && p.stock > 0 && (
                    <p className="text-xs font-semibold text-amber-600">
                      Restam só {p.stock}!
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
