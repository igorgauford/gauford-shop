"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

export interface ProductCarouselItem {
  id: number;
  title: string;
  imageUrl: string | null;
  salePriceCents: number;
  oldPriceCents: number | null;
  categoryName: string | null;
  brand: string | null;
  badge: string;
  badgeClass: string;
}

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function VitrineCard({ item }: { item: ProductCarouselItem }) {
  return (
    <Link
      href={`/loja/${item.id}`}
      className="group block w-44 shrink-0 overflow-hidden rounded-xl bg-white text-slate-900 shadow-lg ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:ring-2 hover:ring-amber-400 sm:w-52"
    >
      <div className="relative">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.title}
            className="h-36 w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-36 w-full items-center justify-center bg-slate-200 text-4xl">
            📦
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/30 to-transparent" />
        <span
          className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide shadow ${item.badgeClass}`}
        >
          {item.badge}
        </span>
      </div>
      <div className="p-3">
        {item.categoryName && (
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {item.categoryName}
            {item.brand ? ` · ${item.brand}` : ""}
          </p>
        )}
        <p className="mt-0.5 line-clamp-2 min-h-10 text-sm font-medium leading-snug">
          {item.title}
        </p>
        <div className="mt-1.5 flex items-end justify-between gap-2">
          <div>
            {item.oldPriceCents && (
              <p className="text-xs leading-none text-slate-400 line-through">
                {brl(item.oldPriceCents)}
              </p>
            )}
            <p className="text-base font-bold leading-tight text-[#0b1f3a]">
              {brl(item.salePriceCents)}
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-[#0b1f3a] shadow transition group-hover:bg-amber-400">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * Vitrine giratória da home: painel no padrão visual da loja (azul-marinho
 * com faixa âmbar) onde as fotos dos produtos em oferta, novidades e
 * destaques vão passando sozinhas. Pausa no mouse/toque; setas âmbar
 * permitem navegar na mão. Sem produtos ativos, não aparece.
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
      const card = el.querySelector<HTMLElement>(":scope > a");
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

  const nudge = (dir: number) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(":scope > a");
    const step = (card ? card.offsetWidth + 16 : 220) * 2;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#14335f] to-[#0b1f3a] shadow-xl ring-1 ring-amber-400/25">
        <div className="h-1 bg-gradient-to-r from-amber-600 via-amber-300 to-amber-600" />
        <div className="p-4 sm:p-5">
          <div
            ref={trackRef}
            onMouseEnter={pause}
            onMouseLeave={resume}
            onTouchStart={pause}
            onTouchEnd={resume}
            className="flex gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item) => (
              <VitrineCard key={item.id} item={item} />
            ))}
          </div>
        </div>
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => nudge(-1)}
              aria-label="Produtos anteriores"
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-[#0b1f3a] shadow-lg transition hover:bg-amber-400"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              aria-label="Próximos produtos"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-[#0b1f3a] shadow-lg transition hover:bg-amber-400"
            >
              ›
            </button>
          </>
        )}
      </div>
    </section>
  );
}
