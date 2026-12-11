"use client";

import { useCallback, useEffect, useState } from "react";

type Slide = { kind: "video" | "image"; src: string };

/**
 * Galeria do produto: carrossel com snap (arrastar/deslizar) e, ao
 * clicar numa foto, lightbox em tela cheia com setas de navegação,
 * miniaturas, fechamento no fundo/Esc e zoom por clique na foto.
 * Quando o produto tem vídeo (videoUrl), ele é o primeiro slide.
 */
export default function ProductGallery({
  images,
  title,
  videoUrl,
  extraImages,
}: {
  images: string[];
  title: string;
  videoUrl?: string | null;
  /** Fotos das opções (cor/modelo) que ainda não estão na galeria. */
  extraImages?: string[];
}) {
  const allImages = [...images];
  for (const url of extraImages ?? []) {
    if (url && !allImages.includes(url)) allImages.push(url);
  }
  const slides: Slide[] = [
    ...(videoUrl ? [{ kind: "video" as const, src: videoUrl }] : []),
    ...allImages.map((src) => ({ kind: "image" as const, src })),
  ];

  const [open, setOpen] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const close = useCallback(() => {
    setOpen(null);
    setZoomed(false);
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      setOpen((cur) =>
        cur === null
          ? cur
          : (cur + dir + slides.length) % slides.length,
      );
      setZoomed(false);
    },
    [slides.length],
  );

  const goTo = useCallback((idx: number) => {
    setOpen(idx);
    setZoomed(false);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  if (slides.length === 0) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-lg bg-slate-200 text-6xl">
        📦
      </div>
    );
  }

  const current = open !== null ? slides[open] : null;

  return (
    <div>
      <div
        id="product-gallery"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
      >
        {slides.map((slide, i) =>
          slide.kind === "video" ? (
            <div
              key={i}
              data-src={slide.src}
              className="w-full shrink-0 snap-center"
            >
              <video
                src={slide.src}
                controls
                playsInline
                preload="metadata"
                className="max-h-96 w-full rounded-lg bg-black object-contain"
                aria-label={`Vídeo de ${title}`}
              />
            </div>
          ) : (
            <button
              key={i}
              type="button"
              data-src={slide.src}
              onClick={() => goTo(i)}
              aria-label={`Ampliar foto ${i + 1}`}
              className="w-full shrink-0 cursor-zoom-in snap-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.src}
                alt={`${title} — foto ${i + 1}`}
                className="max-h-96 w-full rounded-lg bg-white object-contain"
                loading={i === 0 ? "eager" : "lazy"}
              />
            </button>
          ),
        )}
      </div>
      {slides.length > 1 && (
        <p className="mt-1 text-center text-xs text-slate-400">
          {videoUrl
            ? `Arraste para ver o vídeo e as ${allImages.length} fotos`
            : `Arraste para ver as ${allImages.length} fotos`}
        </p>
      )}

      {open !== null && current && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95"
          role="dialog"
          aria-modal="true"
          aria-label={`Fotos de ${title}`}
          onClick={close}
        >
          <div
            className="flex items-center justify-between px-4 py-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm">
              {open + 1} / {slides.length}
            </span>
            <span className="hidden text-xs text-white/60 sm:block">
              {current.kind === "image"
                ? "Clique na foto para dar zoom"
                : "Vídeo do produto"}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Fechar"
              className="rounded-full bg-white/10 px-3 py-1 text-lg leading-none text-white transition hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-hidden px-12"
            onClick={(e) => e.stopPropagation()}
          >
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Anterior"
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl leading-none text-white transition hover:bg-white/20"
              >
                ‹
              </button>
            )}
            {current.kind === "video" ? (
              <video
                src={current.src}
                controls
                autoPlay
                playsInline
                className="max-h-full max-w-full rounded-lg bg-black object-contain"
                aria-label={`Vídeo de ${title}`}
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={current.src}
                alt={`${title} — foto ${open + 1}`}
                onClick={() => setZoomed((z) => !z)}
                className={`max-h-full max-w-full rounded-lg object-contain transition-transform duration-200 ${
                  zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                }`}
              />
            )}
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Próximo"
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl leading-none text-white transition hover:bg-white/20"
              >
                ›
              </button>
            )}
          </div>

          {slides.length > 1 && (
            <div
              className="flex justify-center gap-2 overflow-x-auto px-4 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              {slides.map((slide, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={
                    slide.kind === "video" ? "Ver vídeo" : `Ver foto ${i + 1}`
                  }
                  className={`shrink-0 rounded-md ring-2 transition ${
                    i === open
                      ? "ring-amber-400"
                      : "opacity-60 ring-transparent hover:opacity-100"
                  }`}
                >
                  {slide.kind === "video" ? (
                    <span className="flex h-14 w-14 items-center justify-center rounded-md bg-slate-800 text-lg text-white">
                      ▶
                    </span>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={slide.src}
                      alt=""
                      className="h-14 w-14 rounded-md bg-white object-contain"
                      loading="lazy"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
