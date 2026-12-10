import { db } from "@/lib/db";
import { getSupplierMetrics } from "@/lib/suppliers/metrics";
import {
  effectiveMarginPercent,
  profitAtPrice,
  suggestedPrice,
} from "@/lib/pricing/engine";
import { scoreProduct, type ScoreInput } from "@/lib/scoring/score";

export interface ScoringRunResult {
  scored: number;
  opportunities: number;
}

/**
 * Pontua todos os produtos não arquivados com dados reais do banco e
 * grava o resultado no produto (score, classificação, fatores e
 * motivos). Roda dentro da rotina da automação e alimenta o contador
 * de oportunidades do painel. Oportunidade = elegível e score >= 55
 * ("Boa" ou "Excelente").
 */
export async function scoreAllProducts(): Promise<ScoringRunResult> {
  const config = await db.pricingConfig.findUnique({ where: { id: 1 } });
  if (!config) return { scored: 0, opportunities: 0 };

  const products = await db.marketplaceProduct.findMany({
    where: { status: { not: "ARCHIVED" } },
    include: {
      supplier: true,
      categoryRef: { select: { marginPercent: true } },
      images: { select: { id: true } },
      priceHistory: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { salePriceCents: true },
      },
      _count: { select: { priceHistory: true } },
    },
    take: 500,
  });
  if (products.length === 0) return { scored: 0, opportunities: 0 };

  const [sold, favs, revs, perSupplier] = await Promise.all([
    db.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { not: null }, order: { status: { not: "CANCELLED" } } },
      _sum: { quantity: true },
    }),
    db.favorite.groupBy({ by: ["productId"], _count: { _all: true } }),
    db.review.groupBy({ by: ["productId"], _count: { _all: true } }),
    db.marketplaceProduct.groupBy({ by: ["supplierId"], _count: { _all: true } }),
  ]);
  const soldMap = new Map(sold.map((r) => [r.productId, r._sum.quantity ?? 0]));
  const favMap = new Map(favs.map((r) => [r.productId, r._count._all]));
  const revMap = new Map(revs.map((r) => [r.productId, r._count._all]));
  const supplierCountMap = new Map(
    perSupplier.map((r) => [r.supplierId, r._count._all]),
  );

  let opportunities = 0;
  // Confiabilidade real por fornecedor (Etapa E), quando há dados.
  const reliabilityMap = new Map<number, number | null>();
  for (const sid of Array.from(new Set(products.map((p) => p.supplierId)))) {
    const metrics = await getSupplierMetrics(sid).catch(() => null);
    reliabilityMap.set(sid, metrics?.reliability ?? null);
  }

  for (const p of products) {
    const priceInput = { costCents: p.costCents, shippingCents: p.shippingCents };
    const atSale =
      p.salePriceCents > 0
        ? profitAtPrice(priceInput, p.salePriceCents, config, p.supplier)
        : null;
    const suggested = suggestedPrice(
      priceInput,
      config,
      p.supplier,
      effectiveMarginPercent(
        p.marginPercent,
        p.categoryRef?.marginPercent,
        p.supplier?.marginPercent,
        config,
      ),
    );

    const hist = p.priceHistory;
    const lastChange =
      hist.length >= 2 && hist[1].salePriceCents > 0
        ? ((hist[0].salePriceCents - hist[1].salePriceCents) /
            hist[1].salePriceCents) *
          100
        : null;

    const input: ScoreInput = {
      title: p.title,
      imageUrl: p.imageUrl,
      galleryCount: p.images.length,
      description: p.description,
      brand: p.brand,
      hasSpecs: p.specs != null,
      hasCategory: p.categoryId != null,
      costCents: p.costCents,
      shippingCents: p.shippingCents,
      marginAtSalePercent: atSale ? atSale.marginPercent : null,
      marginAtSuggestedPercent: suggested ? suggested.marginPercent : null,
      status: p.status,
      stock: p.stock,
      estimatedDays: p.estimatedDays,
      priceHistoryCount: p._count.priceHistory,
      lastPriceChangePercent: lastChange,
      soldQty: soldMap.get(p.id) ?? 0,
      favorites: favMap.get(p.id) ?? 0,
      reviewsCount: revMap.get(p.id) ?? 0,
      externalPopularity: null,
      supplier: {
        active: p.supplier.active,
        integrationMode: p.supplier.integrationMode,
        hasError: p.supplier.lastError != null,
        productCount: supplierCountMap.get(p.supplierId) ?? 0,
        reliability: reliabilityMap.get(p.supplierId) ?? null,
      },
      minMarginPercent: config.minMarginPercent,
      desiredMarginPercent: config.desiredMarginPercent,
    };

    const result = scoreProduct(input);
    if (result.eligible && result.score >= 55) opportunities++;

    if (p.score !== result.score || p.scoreClass !== result.classification) {
      await db.marketplaceProduct.update({
        where: { id: p.id },
        data: {
          score: result.score,
          scoreClass: result.classification,
          scoreUpdatedAt: new Date(),
          scoreDetail: {
            factors: result.factors,
            eligible: result.eligible,
            reasons: result.reasons,
            marginUsedPercent: result.marginUsedPercent,
          },
        },
      });
    }
  }

  return { scored: products.length, opportunities };
}
