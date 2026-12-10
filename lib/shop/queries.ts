import { db } from "@/lib/db";

const includeCard = {
  categoryRef: true,
  priceHistory: { orderBy: { createdAt: "desc" as const }, take: 2 },
};

/** Produtos em destaque (Tesouros). */
export async function getFeatured(limit = 8) {
  return db.marketplaceProduct.findMany({
    where: { status: "ACTIVE", featured: true },
    orderBy: [{ updatedAt: "desc" }],
    take: limit,
    include: includeCard,
  });
}

/** Ofertas: preço atual menor que o registro anterior de preço. */
export async function getOffers(limit = 8) {
  const products = await db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ updatedAt: "desc" }],
    take: 60,
    include: includeCard,
  });
  return products
    .filter((p) => {
      const prev = p.priceHistory[1];
      return prev && prev.salePriceCents > p.salePriceCents;
    })
    .slice(0, limit);
}

/** Mais vendidos: quantidade vendida em pedidos não cancelados. */
export async function getBestSellers(limit = 8) {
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
    include: includeCard,
  });
  return products
    .sort((a, b) => (sold.get(b.id) || 0) - (sold.get(a.id) || 0))
    .slice(0, limit);
}

/** Novidades: cadastrados mais recentemente. */
export async function getNewest(limit = 8) {
  return db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: includeCard,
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
