"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getPricingConfig } from "@/lib/pricing/config";
import {
  applyVariationLimit,
  belowMinMargin,
  effectiveMarginPercent,
  suggestedPrice,
} from "@/lib/pricing/engine";

function requirePricing() {
  const session = getAdminSession();
  if (!session || !can(session.role, "PRECIFICACAO")) {
    throw new Error("Acesso negado");
  }
  return session;
}

function parsePercent(value: FormDataEntryValue | null): number {
  const n = Number(String(value || "0").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseReais(value: FormDataEntryValue | null): number | null {
  const raw = String(value || "").trim().replace(/\./g, "").replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

export async function savePricingConfig(formData: FormData) {
  requirePricing();
  const rounding = Number(String(formData.get("roundingStep") || "0,10").replace(",", "."));
  await db.pricingConfig.upsert({
    where: { id: 1 },
    update: {
      minMarginPercent: parsePercent(formData.get("minMargin")),
      desiredMarginPercent: parsePercent(formData.get("desiredMargin")),
      markupPercent: String(formData.get("markup") || "").trim()
        ? parsePercent(formData.get("markup"))
        : null,
      minPriceCents: parseReais(formData.get("minPrice")),
      roundingStepCents: Math.max(1, Math.round(rounding * 100)),
      gatewayFeePercent: parsePercent(formData.get("gatewayFeePercent")),
      gatewayFixedFeeCents: parseReais(formData.get("gatewayFixedFee")) ?? 0,
      taxPercent: parsePercent(formData.get("taxPercent")),
      maxVariationPercent: String(formData.get("maxVariation") || "").trim()
        ? parsePercent(formData.get("maxVariation"))
        : null,
    },
    create: {
      id: 1,
      minMarginPercent: parsePercent(formData.get("minMargin")),
      desiredMarginPercent: parsePercent(formData.get("desiredMargin")),
      markupPercent: String(formData.get("markup") || "").trim()
        ? parsePercent(formData.get("markup"))
        : null,
      minPriceCents: parseReais(formData.get("minPrice")),
      roundingStepCents: Math.max(1, Math.round(rounding * 100)),
      gatewayFeePercent: parsePercent(formData.get("gatewayFeePercent")),
      gatewayFixedFeeCents: parseReais(formData.get("gatewayFixedFee")) ?? 0,
      taxPercent: parsePercent(formData.get("taxPercent")),
      maxVariationPercent: String(formData.get("maxVariation") || "").trim()
        ? parsePercent(formData.get("maxVariation"))
        : null,
    },
  });
  revalidatePath("/admin/precificacao");
  redirect("/admin/precificacao?salvo=1");
}

/**
 * Recalcula os preços de venda a partir dos custos atuais e aplica a regra
 * de proteção: produto ativo com margem abaixo da mínima é pausado.
 */
export async function recalculatePrices() {
  revalidateTag("catalog");
  requirePricing();
  const config = await getPricingConfig();
  const products = await db.marketplaceProduct.findMany({
    where: { status: { not: "ARCHIVED" } },
    include: {
      supplier: true,
      categoryRef: { select: { marginPercent: true } },
    },
  });

  let updated = 0;
  let paused = 0;
  let limited = 0;

  for (const p of products) {
    const margin = effectiveMarginPercent(
      p.marginPercent,
      p.categoryRef?.marginPercent,
      p.supplier?.marginPercent,
      config,
    );
    const suggestion = suggestedPrice(
      { costCents: p.costCents, shippingCents: p.shippingCents },
      config,
      p.supplier,
      margin,
    );
    let appliedPrice = suggestion?.salePriceCents ?? null;
    let wasLimited = false;
    if (suggestion && p.costCents > 0) {
      const lim = applyVariationLimit(
        p.salePriceCents,
        suggestion.salePriceCents,
        config.maxVariationPercent,
        config.roundingStepCents,
      );
      appliedPrice = lim.priceCents;
      wasLimited = lim.limited;
    }
    if (appliedPrice != null && appliedPrice !== p.salePriceCents && p.costCents > 0) {
      await db.marketplaceProduct.update({
        where: { id: p.id },
        data: { salePriceCents: appliedPrice },
      });
      await db.priceHistory.create({
        data: {
          productId: p.id,
          costCents: p.costCents,
          salePriceCents: appliedPrice,
          reason: wasLimited ? "reprice-auto-limitado" : "reprice-auto",
        },
      });
      updated++;
      if (wasLimited) limited++;
    }

    const currentPrice = appliedPrice != null && p.costCents > 0 ? appliedPrice : p.salePriceCents;
    if (
      p.status === "ACTIVE" &&
      belowMinMargin(
        { costCents: p.costCents, shippingCents: p.shippingCents },
        currentPrice,
        config,
        p.supplier,
      )
    ) {
      await db.marketplaceProduct.update({
        where: { id: p.id },
        data: { status: "PAUSED" },
      });
      await db.integrationLog.create({
        data: {
          supplierId: p.supplierId,
          scope: "pricing",
          level: "WARN",
          message: `Produto "${p.title}" pausado automaticamente: margem abaixo da mínima (${config.minMarginPercent}%).`,
        },
      });
      paused++;
    }
  }

  revalidatePath("/admin/precificacao");
  revalidatePath("/admin/produtos");
  revalidatePath("/loja");
  redirect(`/admin/precificacao?recalc=${updated}&pausados=${paused}&limitados=${limited}`);
}
