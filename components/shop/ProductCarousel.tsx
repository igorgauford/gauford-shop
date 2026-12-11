"use client";

import { useEffect, useRef } from "react";

import ProductMiniCard from "./ProductMiniCard";

type CardProduct = React.ComponentProps<typeof ProductMiniCard>["product"];

export interface ProductCarouselItem {
  product: CardProduct;
  badge: string;
  badgeClass: string;
}

/**
 * Vitrine giratória da home: as fotos dos produtos (ofertas, novidades e
 * destaques) vão passando sozinhas; pausa quando o visitante passa o mouse
 * ou toca. Só aparece quando há produtos ativos — sem produtos, some.
 */
export default function ProductCarousel({
  items,
}: {
  items: ProductCarouselItem[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    if (items.length <= 1) return;
    const t = window.setInterval(() => {
      const el = trackRef.current;
      if (!el || pausedRef.current) return;
      const card = el.querySelector<HTMLElement>(":scope > div");
      const step = card ? card.offsetWidth + 16 : 220;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 2800);
    return () => window.clearInterval(t);
  }, [items.length]);

  if (items.length === 0) return null;

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4">
      <h2 className="text-xl font-bold sm:text-2xl">🎠 Vitrine giratória</h2>
      <p className="mt-1 text-sm text-slate-300">
        Ofertas, novidades e destaques passando — toque num produto pra ver.
      </p>
      <div
        ref={trackRef}
        onMouseEnter={pause}
        onMouseLeave={resume}
        onTouchStart={pause}
        onTouchEnd={resume}
        className="mt-4 flex gap-4 overflow-x-auto scroll-smooth pb-2"
      >
        {items.map(({ product, badge, badgeClass }) => (
          <div key={product.id} className="relative shrink-0">
            <ProductMiniCard product={product} />
            <span
              className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide shadow ${badgeClass}`}
            >
              {badge}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
