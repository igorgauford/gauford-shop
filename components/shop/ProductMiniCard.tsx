import Link from "next/link";

import { oldPriceOf } from "@/lib/shop/queries";
import PriceInfo, { StockBadge } from "@/components/shop/PriceInfo";

export function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

type CardProduct = {
  id: number;
  title: string;
  imageUrl: string | null;
  salePriceCents: number;
  estimatedDays: number | null;
  stock: number | null;
  brand: string | null;
  categoryRef: { name: string } | null;
  priceHistory?: { salePriceCents: number }[];
};

export default function ProductMiniCard({ product }: { product: CardProduct }) {
  const old = oldPriceOf(product);
  return (
    <Link
      href={`/loja/${product.id}`}
      className="group block w-44 shrink-0 overflow-hidden rounded-xl bg-white text-slate-900 shadow transition-transform hover:-translate-y-0.5 sm:w-52"
    >
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.title}
          className="h-36 w-full bg-white object-contain p-2"
          loading="lazy"
        />
      ) : (
        <div className="flex h-36 w-full items-center justify-center bg-slate-200 text-4xl">
          📦
        </div>
      )}
      <div className="p-3">
        {product.categoryRef && (
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {product.categoryRef.name}
            {product.brand ? ` · ${product.brand}` : ""}
          </p>
        )}
        <p className="mt-0.5 line-clamp-2 min-h-10 text-sm font-medium leading-snug">
          {product.title}
        </p>
        <div className="mt-1">
          <PriceInfo priceCents={product.salePriceCents} oldPriceCents={old} />
        </div>
        <StockBadge stock={product.stock} className="mt-2" />
      </div>
    </Link>
  );
}
