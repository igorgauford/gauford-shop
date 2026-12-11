// Desconto para pagamento no Pix, aplicado direto no checkout da loja.
// Decisão do Igor em 2026-12-11: cliente que paga com Pix ganha 5% de
// desconto sobre o valor dos produtos (depois do cupom, sem o frete).
// Cartão de crédito não tem desconto.
export const PIX_DISCOUNT_PERCENT = 5;

export function pixDiscountCents(baseCents: number): number {
  if (baseCents <= 0) return 0;
  return Math.floor((baseCents * PIX_DISCOUNT_PERCENT) / 100);
}

export function pixPriceCents(fullCents: number): number {
  return fullCents - pixDiscountCents(fullCents);
}
