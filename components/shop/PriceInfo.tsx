import {
  pixPriceCents,
  PIX_DISCOUNT_PERCENT,
} from "@/lib/checkout/pix-discount";

function fmt(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** Maior numero de parcelas (ate 12x) com parcela minima de R$ 30. */
export function installmentPlan(priceCents: number): {
  count: number;
  valueCents: number;
} {
  const byMin = Math.floor(priceCents / 3000);
  const count = Math.max(1, Math.min(12, byMin));
  return { count, valueCents: Math.round(priceCents / count) };
}

/**
 * Bloco de preco chamativo e VERDADEIRO:
 * - preco antigo riscado + selo -% so quando houve queda real registrada
 *   (PriceHistory), nunca preco ficticio;
 * - preco no Pix com o desconto real de 5% do checkout;
 * - parcelamento no cartao (ate 12x, como no checkout);
 * - frete gratis (frete embutido no preco, politica real da loja).
 */
export default function PriceInfo({
  priceCents,
  oldPriceCents,
  size = "card",
}: {
  priceCents: number;
  oldPriceCents?: number | null;
  size?: "card" | "page";
}) {
  const pix = pixPriceCents(priceCents);
  const plan = installmentPlan(priceCents);
  const pct =
    oldPriceCents && oldPriceCents > priceCents
      ? Math.round((1 - priceCents / oldPriceCents) * 100)
      : null;
  const page = size === "page";

  return (
    <div>
      <p
        className={`font-bold text-green-600 ${page ? "text-base" : "text-xs"}`}
      >
        Frete grátis
      </p>
      {oldPriceCents && oldPriceCents > priceCents && (
        <p className={`mt-0.5 flex items-center gap-2 ${page ? "text-base" : "text-sm"}`}>
          <span className="text-slate-400 line-through">
            {fmt(oldPriceCents)}
          </span>
          {pct != null && pct > 0 && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
              −{pct}%
            </span>
          )}
        </p>
      )}
      <p
        className={`font-bold text-[#0b1f3a] ${page ? "text-3xl" : "text-lg"}`}
      >
        {fmt(priceCents)}
      </p>
      <p
        className={`font-semibold text-green-700 ${page ? "text-lg" : "text-sm"}`}
      >
        {fmt(pix)} no Pix (−{PIX_DISCOUNT_PERCENT}%)
      </p>
      <p className={`text-slate-500 ${page ? "text-sm" : "text-xs"}`}>
        ou {plan.count}x de {fmt(plan.valueCents)} no cartão
      </p>
    </div>
  );
}

/**
 * Selo de urgencia com o estoque REAL do fornecedor (campo stock):
 * aparece so quando o estoque esta acabando (ate 99 unidades).
 */
export function StockBadge({
  stock,
  className = "",
}: {
  stock: number | null | undefined;
  className?: string;
}) {
  if (stock == null || stock <= 0 || stock > 99) return null;
  return (
    <p
      className={`inline-block rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-600 ${className}`}
    >
      {stock === 1 ? "Resta 1 unid." : `Restam ${stock} unid.`}
    </p>
  );
}
