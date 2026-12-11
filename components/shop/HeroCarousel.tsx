"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export interface HeroBanner {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  linkUrl: string | null;
}

const DEFAULT_SLIDE: HeroBanner = {
  id: 0,
  title: "Gauford Gaming Shop",
  subtitle:
    "Preço claro, compra protegida e rastreio em tempo real. Pague com Pix ou cartão de crédito pelo PagBank.",
  imageUrl: null,
  linkUrl: "/loja",
};

export default function HeroCarousel({ banners }: { banners: HeroBanner[] }) {
  const slides = banners.length > 0 ? banners : [DEFAULT_SLIDE];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const t = window.setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      5500,
    );
    return () => window.clearInterval(t);
  }, [slides.length, paused]);

  const go = (dir: number) =>
    setIndex((i) => (i + dir + slides.length) % slides.length);

  return (
    <div
      className="mx-auto mt-6 max-w-6xl px-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-60 overflow-hidden rounded-2xl bg-gradient-to-br from-[#123058] to-[#0b1f3a] shadow-xl ring-1 ring-white/10 sm:h-72 lg:h-80">
        {slides.map((b, i) => {
          const content = (
            <>
              {b.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading={i === 0 ? "eager" : "lazy"}
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f3a] via-[#0b1f3a]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
                <p className="max-w-2xl text-2xl font-bold leading-tight text-white drop-shadow sm:text-4xl">
                  {b.title}
                </p>
                {b.subtitle && (
                  <p className="mt-2 max-w-xl text-sm text-slate-200 drop-shadow sm:text-base">
                    {b.subtitle}
                  </p>
                )}
                {b.linkUrl && (
                  <span className="mt-4 inline-block rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#0b1f3a]">
                    Ver agora →
                  </span>
                )}
              </div>
            </>
          );
          const cls = `absolute inset-0 transition-opacity duration-700 ${
            i === index ? "opacity-100" : "pointer-events-none opacity-0"
          }`;
          return b.linkUrl ? (
            <Link
              key={b.id}
              href={b.linkUrl}
              className={cls}
              aria-hidden={i !== index}
              tabIndex={i === index ? 0 : -1}
            >
              {content}
            </Link>
          ) : (
            <div key={b.id} className={cls} aria-hidden={i !== index}>
              {content}
            </div>
          );
        })}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Banner anterior"
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-xl text-white backdrop-blur-sm transition hover:bg-black/60"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Próximo banner"
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-xl text-white backdrop-blur-sm transition hover:bg-black/60"
            >
              ›
            </button>
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2">
              {slides.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Ir para o banner ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    i === index ? "w-7 bg-amber-400" : "w-2.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
