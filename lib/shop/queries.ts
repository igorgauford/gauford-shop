import { unstable_cache } from "next/cache";

import { db } from "@/lib/db";

/**
 * Cache do catalogo (60s + invalidacao pela tag "catalog" nas acoes do
 * painel). As paginas publicas consultavam o banco varias vezes por
 * visita; com o cache, a navegacao fica muito mais rapida. Os campos de
 * data voltam como texto apos o cache — nenhuma tela chama metodos de
 * Date nesses dados (so ordenacao/leitura de valores).
 */
// 2026-12-18 (cota do Neon): 60s fazia qualquer visita espacada mais de
// 1 min repuxar o catalogo do banco. 15 min + selecao enxuta (cardSelect)
// cortam a transferencia em mais de 10x. Mudanca feita direto no banco
// (rotina de estoque) aparece na vitrine em ate 15 min; a pagina do
// produto continua sem cache, entao preco/estoque dela sao sempre atuais.
const cacheOpts = { tags: ["catalog"], revalidate: 900 };


/**
 * Selecao enxuta para a LISTAGEM da loja: so os campos que o card usa.
 * Antes a consulta trazia a linha inteira (descricao longa, externalProof
 * com avaliacoes, specs etc.) dos ~700 produtos a cada navegacao — era a
 * causa da lentidao ao abrir categorias e da sensacao de menu travado.
 */
const cardSelect = {
  id: true,
  title: true,
  imageUrl: true,
  salePriceCents: true,
  brand: true,
  categoryId: true,
  stock: true,
  estimatedDays: true,
  featured: true,
  groupLabel: true,
  groupOrder: true,
  createdAt: true,
  categoryRef: { select: { name: true } },
  priceHistory: {
    orderBy: { createdAt: "desc" as const },
    take: 2,
    select: { salePriceCents: true },
  },
};

/** Produtos em destaque (Tesouros). */
async function featuredQuery() {
  return db.marketplaceProduct.findMany({
    where: { status: "ACTIVE", featured: true },
    orderBy: [{ updatedAt: "desc" }],
    take: 24,
    select: cardSelect,
  });
}

/** Ofertas: preço atual menor que o registro anterior de preço. */
async function offersQuery() {
  const products = await db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ updatedAt: "desc" }],
    take: 60,
    select: cardSelect,
  });
  return products
    .filter((p) => {
      const prev = p.priceHistory[1];
      return prev && prev.salePriceCents > p.salePriceCents;
    })
    .slice(0, 24);
}

/** Mais vendidos: quantidade vendida em pedidos não cancelados. */
async function bestSellersQuery() {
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
  const products = await db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    select: cardSelect,
  });
  return products
    .sort((a, b) => (sold.get(b.id) || 0) - (sold.get(a.id) || 0))
    .slice(0, 24);
}

/** Novidades: cadastrados mais recentemente. */
async function newestQuery() {
  return db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ createdAt: "desc" }],
    take: 24,
    select: cardSelect,
  });
}

/**
 * Recomendados: mistura de destaques e mais vendidos, sem repetir os IDs
 * informados (para a home não mostrar o mesmo produto em toda seção).
 */
export async function getRecommended(excludeIds: number[] = [], limit = 8) {
  const [featured, sellers] = await Promise.all([
    getFeatured(20),
    getBestSellers(20),
  ]);
  const seen = new Set(excludeIds);
  const out: typeof featured = [];
  for (const p of [...featured, ...sellers]) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length >= limit) break;
  }
  if (out.length < limit) {
    const newest = await getNewest(20);
    for (const p of newest) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/** Preço antigo (para riscar) quando o preço caiu. */
export function oldPriceOf(p: {
  salePriceCents: number;
  priceHistory?: { salePriceCents: number }[];
}): number | null {
  const prev = p.priceHistory?.[1];
  return prev && prev.salePriceCents > p.salePriceCents
    ? prev.salePriceCents
    : null;
}

// Uma entrada de cache por secao (antes cada limite — 8, 20, 24 — era uma
// consulta separada: a home puxava "mais vendidos", o catalogo inteiro,
// DUAS vezes por revalidacao).
const featuredCached = unstable_cache(featuredQuery, ["catalog-featured"], cacheOpts);
const offersCached = unstable_cache(offersQuery, ["catalog-offers"], cacheOpts);
const bestSellersCached = unstable_cache(bestSellersQuery, ["catalog-best-sellers"], cacheOpts);
const newestCached = unstable_cache(newestQuery, ["catalog-newest"], cacheOpts);
export const getFeatured = async (limit = 8) => (await featuredCached()).slice(0, limit);
export const getOffers = async (limit = 8) => (await offersCached()).slice(0, limit);
export const getBestSellers = async (limit = 8) => (await bestSellersCached()).slice(0, limit);
export const getNewest = async (limit = 8) => (await newestCached()).slice(0, limit);

/** Banners ativos da home. */
export const getActiveBanners = unstable_cache(
  async () =>
    db.banner.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ["catalog-banners"],
  cacheOpts,
);

/** Banners principais (carrossel do topo da home). */
export const getHeroBanners = unstable_cache(
  async () =>
    db.banner.findMany({
      where: { active: true, position: "principal" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ["catalog-banners-hero"],
  cacheOpts,
);

/** Banners de campanha (meio da home). */
export const getCampaignBanners = unstable_cache(
  async () =>
    db.banner.findMany({
      where: { active: true, position: "campanha" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ["catalog-banners-campaign"],
  cacheOpts,
);

/** Categorias raiz ativas com a contagem de produtos ativos (inclui as filhas). */
export const getRootCategoriesWithCounts = unstable_cache(
  async () => {
    const categories = await db.category.findMany({
      where: { active: true, parentId: null },
      orderBy: { name: "asc" },
      include: { children: { where: { active: true }, select: { id: true } } },
    });
    const grouped = await db.marketplaceProduct.groupBy({
      by: ["categoryId"],
      where: { status: "ACTIVE", categoryId: { not: null } },
      _count: { _all: true },
    });
    const byCategory = new Map<number, number>();
    for (const g of grouped) {
      if (g.categoryId != null) byCategory.set(g.categoryId, g._count._all);
    }
    return categories.map((c) => {
      let count = byCategory.get(c.id) || 0;
      for (const child of c.children) count += byCategory.get(child.id) || 0;
      return { id: c.id, name: c.name, slug: c.slug, icon: c.icon, count };
    });
  },
  ["catalog-root-categories-counts"],
  cacheOpts,
);

/** Categorias raiz ativas (chips da home). */
export const getRootCategories = unstable_cache(
  async () =>
    db.category.findMany({
      where: { active: true, parentId: null },
      orderBy: { name: "asc" },
    }),
  ["catalog-root-categories"],
  cacheOpts,
);

/** Todas as categorias ativas com as filhas (pagina da loja). */
export const getAllActiveCategories = unstable_cache(
  async () =>
    db.category.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      include: { children: { where: { active: true } } },
    }),
  ["catalog-categories"],
  cacheOpts,
);


/** Todos os produtos ACTIVE com os dados do card (pagina da loja filtra em memoria). */
export const getAllActiveProducts = unstable_cache(
  async () =>
    db.marketplaceProduct.findMany({
      where: { status: "ACTIVE" },
      select: cardSelect,
    }),
  ["catalog-products"],
  cacheOpts,
);

/** Quantidade vendida por produto (pedidos nao cancelados), em cache. */
async function soldQuantitiesQuery(): Promise<[number, number][]> {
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
  return Array.from(sold.entries());
}

export const getSoldQuantities = unstable_cache(
  soldQuantitiesQuery,
  ["catalog-sold-quantities"],
  cacheOpts,
);
