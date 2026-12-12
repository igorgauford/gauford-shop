import Link from "next/link";

import ShopHeader from "@/components/shop/ShopHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { brl } from "@/components/shop/ProductMiniCard";
import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import {
  getAllActiveCategories,
  getAllActiveProducts,
  getSoldQuantities,
  oldPriceOf,
} from "@/lib/shop/queries";
import PriceInfo, { StockBadge } from "@/components/shop/PriceInfo";
import { toggleFavorite } from "@/lib/shop/actions";
import { addToCart } from "@/lib/cart/actions";

export const dynamic = "force-dynamic";

function parseReaisParam(v?: string): number | null {
  if (!v) return null;
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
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
    ordenar?: string;
    precoMin?: string;
    precoMax?: string;
    marca?: string;
    limite?: string;
  };
}) {
  // Catalogo vem do cache (tag "catalog", 60s): categorias e produtos
  // sao buscados uma unica vez e os filtros/ordenacao acontecem em
  // memoria — a pagina nao espera varias consultas seguidas ao banco.
  const [allCategories, allActiveProducts] = await Promise.all([
    getAllActiveCategories(),
    getAllActiveProducts(),
  ]);
  const parents = allCategories.filter((c) => !c.parentId);
  // Chips de categorias com produtos: pais (a subcategoria aparece ao abrir o pai).
  const withProducts = new Set(
    allActiveProducts
      .map((p) => p.categoryId)
      .filter((id): id is number => id != null),
  );

  const selected = searchParams.categoria
    ? allCategories.find((c) => c.slug === searchParams.categoria)
    : undefined;

  // Item do menu que fica destacado (claro) conforme a página atual da loja.
  const menuActive = searchParams.ofertas
    ? "ofertas"
    : searchParams.vendidos
      ? "vendidos"
      : searchParams.novidades
        ? "novidades"
        : searchParams.destaques
          ? "tesouros"
          : searchParams.categoria === "games"
            ? "games"
            : searchParams.categoria
              ? "categorias"
              : "loja";
  const selectedParent = selected
    ? selected.parentId
      ? allCategories.find((c) => c.id === selected.parentId)
      : selected
    : undefined;
  const childIds =
    selectedParent?.children.map((c) => c.id) ??
    (selected ? [] : []);
  const categoryFilterIds = selected
    ? [selected.id, ...(selected.parentId ? [] : childIds)]
    : undefined;

  const brands = Array.from(
    new Set(
      allActiveProducts
        .map((p) => p.brand)
        .filter((b): b is string => !!b),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const priceMin = parseReaisParam(searchParams.precoMin);
  const priceMax = parseReaisParam(searchParams.precoMax);
  const ordenar = searchParams.ordenar || (searchParams.vendidos ? "vendidos" : "");

  const timeOf = (v: unknown) => new Date(v as string).getTime();
  const q = searchParams.q?.toLowerCase();
  let products = allActiveProducts.filter((p) => {
    if (
      categoryFilterIds &&
      !(p.categoryId != null && categoryFilterIds.includes(p.categoryId))
    )
      return false;
    if (searchParams.destaques && !p.featured) return false;
    if (searchParams.marca && p.brand !== searchParams.marca) return false;
    if (priceMin != null && p.salePriceCents < priceMin) return false;
    if (priceMax != null && p.salePriceCents > priceMax) return false;
    if (q && !p.title.toLowerCase().includes(q)) return false;
    return true;
  });
  if (ordenar === "menor-preco") {
    products = [...products].sort((a, b) => a.salePriceCents - b.salePriceCents);
  } else if (ordenar === "maior-preco") {
    products = [...products].sort((a, b) => b.salePriceCents - a.salePriceCents);
  } else if (ordenar === "novidades" || searchParams.novidades) {
    products = [...products].sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
  } else {
    // Padrão da loja (pedido do Igor, 2026-12-11): produtos agrupados por
    // tipo dentro da categoria — todos os teclados juntos, depois todos os
    // monitores etc. Ordem: categoria (na visão geral) → ordem do grupo →
    // nome do grupo → título. Sem grupo = vai pro fim da categoria.
    products = [...products].sort(
      (a, b) =>
        (a.categoryRef?.name || "").localeCompare(b.categoryRef?.name || "") ||
        (a.groupOrder ?? 999) - (b.groupOrder ?? 999) ||
        (a.groupLabel || "￿").localeCompare(b.groupLabel || "￿") ||
        a.title.localeCompare(b.title),
    );
  }

  // Mais vendidos: ordena pela quantidade vendida (pedidos não cancelados).
  // A agregacao vem do cache do catalogo (antes era uma consulta ao banco
  // sem cache a cada clique no menu Hot).
  if (ordenar === "vendidos") {
    const sold = new Map(await getSoldQuantities());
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

  // Paginacao leve: mostra 60 por vez (botao "Mostrar mais" soma 60).
  // Antes a pagina desenhava TODOS os produtos de uma vez (~700 cards),
  // deixando cada clique no menu/categoria muito lento.
  const limite = Math.min(
    Math.max(Number(searchParams.limite) || 60, 60),
    720,
  );
  const totalFiltrados = products.length;
  const visibleProducts = products.slice(0, limite);
  const maisHref = (() => {
    if (totalFiltrados <= limite) return null;
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      if (v && k !== "limite") sp.set(k, v);
    }
    sp.set("limite", String(limite + 60));
    return `/loja?${sp.toString()}`;
  })();

  const session = getCustomerSession();
  const favoriteIds = session
    ? new Set(
        (
          await db.favorite.findMany({
            where: { customerId: session.customerId },
            select: { productId: true },
          })
        ).map((f) => f.productId),
      )
    : new Set<number>();

  const chip = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-amber-500 text-[#0b1f3a]"
        : "bg-white/10 text-white hover:bg-white/20"
    }`;

  const inputCls =
    "rounded bg-white/10 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500";
  const selectCls =
    "rounded bg-white/10 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 [&>option]:text-slate-900";

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active={menuActive} />

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">
          {searchParams.destaques
            ? "Tesouros em destaque"
            : searchParams.ofertas
              ? "Ofertas"
              : searchParams.vendidos
                ? "Hot"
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
            className={`w-full ${inputCls}`}
          />
          <button
            type="submit"
            className="rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-[#0b1f3a]"
          >
            Buscar
          </button>
        </form>

        <div id="categorias" className="mt-5 flex scroll-mt-6 flex-wrap gap-2">
          <Link href="/loja" className={chip(!selected && !searchParams.destaques)}>
            Todos
          </Link>
          {parents
            .filter((c) => withProducts.has(c.id) || c.children.some((ch) => withProducts.has(ch.id)) || selectedParent?.id === c.id)
            .map((c) => (
              <Link
                key={c.id}
                href={`/loja?categoria=${c.slug}`}
                className={`${chip(selectedParent?.id === c.id && !selected?.parentId)} inline-flex items-center gap-1.5`}
              >
                {c.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.icon}
                    alt=""
                    className="h-5 w-5 [image-rendering:pixelated]"
                  />
                )}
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

        {selectedParent && selectedParent.children.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              {selectedParent.name}:
            </span>
            <Link
              href={`/loja?categoria=${selectedParent.slug}`}
              className={chip(!selected?.parentId)}
            >
              Todas
            </Link>
            {selectedParent.children.map((c) => (
              <Link
                key={c.id}
                href={`/loja?categoria=${c.slug}`}
                className={`${chip(selected?.id === c.id)} inline-flex items-center gap-1.5`}
              >
                {c.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.icon}
                    alt=""
                    className="h-5 w-5 [image-rendering:pixelated]"
                  />
                )}
                {c.name}
              </Link>
            ))}
          </div>
        )}

        <form
          method="get"
          className="mt-5 flex flex-wrap items-end gap-3 rounded-xl bg-white/5 p-4"
        >
          {searchParams.categoria && (
            <input type="hidden" name="categoria" value={searchParams.categoria} />
          )}
          {searchParams.q && <input type="hidden" name="q" value={searchParams.q} />}
          {searchParams.destaques && <input type="hidden" name="destaques" value="1" />}
          {searchParams.ofertas && <input type="hidden" name="ofertas" value="1" />}
          {brands.length > 0 && (
            <label className="block text-xs font-medium text-slate-300">
              Marca
              <select name="marca" defaultValue={searchParams.marca || ""} className={`mt-1 block ${selectCls}`}>
                <option value="">Todas</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-xs font-medium text-slate-300">
            Preço mín. (R$)
            <input
              name="precoMin"
              inputMode="decimal"
              placeholder="0,00"
              defaultValue={searchParams.precoMin || ""}
              className={`mt-1 block w-28 ${inputCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-300">
            Preço máx. (R$)
            <input
              name="precoMax"
              inputMode="decimal"
              placeholder="999,99"
              defaultValue={searchParams.precoMax || ""}
              className={`mt-1 block w-28 ${inputCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-300">
            Ordenar por
            <select name="ordenar" defaultValue={ordenar} className={`mt-1 block ${selectCls}`}>
              <option value="">Relevância</option>
              <option value="menor-preco">Menor preço</option>
              <option value="maior-preco">Maior preço</option>
              <option value="novidades">Novidades</option>
              <option value="vendidos">Mais vendidos</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-[#0b1f3a]"
          >
            Filtrar
          </button>
          <Link href="/favoritos" className="text-sm text-amber-400 hover:underline">
            ❤️ Meus favoritos
          </Link>
        </form>

        {products.length === 0 ? (
          <p className="mt-10 rounded-xl bg-white/5 p-6 text-slate-300">
            Nenhum produto disponível neste momento. Volte em breve — novos
            produtos estão sendo cadastrados.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {visibleProducts.map((p) => (
              <div
                key={p.id}
                className="relative flex flex-col overflow-hidden rounded-xl bg-white text-slate-900 shadow transition-transform hover:-translate-y-0.5"
              >
                <form action={toggleFavorite} className="absolute right-2 top-2 z-10">
                  <input type="hidden" name="productId" value={p.id} />
                  <button
                    type="submit"
                    title={favoriteIds.has(p.id) ? "Remover dos favoritos" : "Salvar nos favoritos"}
                    className="rounded-full bg-white/90 px-2 py-1 text-sm shadow"
                  >
                    {favoriteIds.has(p.id) ? "❤️" : "🤍"}
                  </button>
                </form>
                <Link href={`/loja/${p.id}`} className="group block">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="h-40 w-full bg-white object-contain p-2"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-slate-200 text-4xl">
                      📦
                    </div>
                  )}
                  <div className="p-3 pb-0">
                    {p.categoryRef && (
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        {p.categoryRef.name}
                        {p.brand ? ` · ${p.brand}` : ""}
                      </p>
                    )}
                    <p className="mt-0.5 line-clamp-2 min-h-10 font-medium leading-snug">
                      {p.title}
                    </p>
                    <div className="mt-2">
                      <PriceInfo
                        priceCents={p.salePriceCents}
                        oldPriceCents={
                          oldPriceOf(p) ?? oldPrice.get(p.id) ?? null
                        }
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Prazo de entrega calculado pelo CEP
                    </p>
                    <StockBadge stock={p.stock} className="mb-1 mt-2" />
                  </div>
                </Link>
                <div className="mt-auto flex items-stretch gap-2 p-3 pt-2">
                  <Link
                    href={`/comparar?ids=${p.id}`}
                    className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-slate-100 px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-[#0b1f3a]"
                  >
                    <span className="text-lg leading-none">⚖️</span>
                    Comparar
                  </Link>
                  <form action={addToCart} className="min-w-0 flex-1">
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="qty" value={1} />
                    <button
                      type="submit"
                      className="flex w-full flex-col items-center justify-center gap-1 rounded-lg bg-[#0b1f3a] px-2 py-2 text-xs font-bold text-white shadow transition hover:bg-[#123058] hover:ring-2 hover:ring-amber-400/70"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/kakele/menu2/carrinho.png"
                        alt=""
                        className="h-6 w-6 [image-rendering:pixelated]"
                      />
                      Carrinho
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
        {maisHref && (
          <div className="mt-8 text-center">
            <Link
              href={maisHref}
              scroll={false}
              className="inline-block rounded-full bg-amber-500 px-6 py-3 text-sm font-bold text-[#0b1f3a] transition hover:bg-amber-400"
            >
              Mostrar mais produtos ({visibleProducts.length} de {totalFiltrados})
            </Link>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
