import type { PricingConfig, Supplier } from "@prisma/client";

/**
 * Motor de precificação (Etapa 3).
 *
 * A margem é calculada SOBRE o preço de venda:
 *   lucro = venda − custo − frete − taxa do gateway (% da venda + fixa)
 *           − impostos (% da venda) − taxa fixa do fornecedor
 *   margem % = lucro / venda
 *
 * O preço sugerido é o menor valor que entrega a margem desejada
 * (a do fornecedor, se definida; senão a global), já com o arredondamento
 * comercial aplicado para cima e respeitando o preço mínimo.
 */

export interface PriceInput {
  costCents: number;
  shippingCents: number;
}

export interface PriceResult {
  salePriceCents: number;
  profitCents: number;
  marginPercent: number;
}

function gatewayCost(salePriceCents: number, config: PricingConfig): number {
  return (
    Math.round((salePriceCents * config.gatewayFeePercent) / 100) +
    config.gatewayFixedFeeCents
  );
}

function taxCost(salePriceCents: number, config: PricingConfig): number {
  return Math.round((salePriceCents * config.taxPercent) / 100);
}

/** Lucro e margem de um produto a um dado preço de venda. */
export function profitAtPrice(
  input: PriceInput,
  salePriceCents: number,
  config: PricingConfig,
  supplier?: Pick<Supplier, "fixedFeeCents"> | null,
): PriceResult {
  const profitCents =
    salePriceCents -
    input.costCents -
    input.shippingCents -
    gatewayCost(salePriceCents, config) -
    taxCost(salePriceCents, config) -
    (supplier?.fixedFeeCents ?? 0);
  return {
    salePriceCents,
    profitCents,
    marginPercent:
      salePriceCents > 0 ? (profitCents / salePriceCents) * 100 : 0,
  };
}

/** Preço de venda sugerido pelas regras de precificação. */
export function suggestedPrice(
  input: PriceInput,
  config: PricingConfig,
  supplier?: Pick<Supplier, "marginPercent" | "fixedFeeCents"> | null,
): PriceResult | null {
  const fixedCosts =
    input.costCents +
    input.shippingCents +
    config.gatewayFixedFeeCents +
    (supplier?.fixedFeeCents ?? 0);

  let raw: number;
  if (config.markupPercent != null) {
    // Modo markup: % sobre os custos; gateway/impostos entram no denominador.
    const denom = 1 - (config.gatewayFeePercent + config.taxPercent) / 100;
    if (denom <= 0) return null;
    raw = (fixedCosts * (1 + config.markupPercent / 100)) / denom;
  } else {
    const marginPct = supplier?.marginPercent ?? config.desiredMarginPercent;
    const denom =
      1 - (marginPct + config.gatewayFeePercent + config.taxPercent) / 100;
    if (denom <= 0) return null;
    raw = fixedCosts / denom;
  }

  let price = Math.ceil(raw);
  if (config.minPriceCents != null) {
    price = Math.max(price, config.minPriceCents);
  }
  const step = Math.max(1, config.roundingStepCents || 10);
  price = Math.ceil(price / step) * step;

  return profitAtPrice(input, price, config, supplier);
}

/** Verdadeiro se, ao preço atual, a margem ficou abaixo da mínima. */
export function belowMinMargin(
  input: PriceInput,
  salePriceCents: number,
  config: PricingConfig,
  supplier?: Pick<Supplier, "fixedFeeCents"> | null,
): boolean {
  if (salePriceCents <= 0) return false;
  return (
    profitAtPrice(input, salePriceCents, config, supplier).marginPercent <
    config.minMarginPercent
  );
}
