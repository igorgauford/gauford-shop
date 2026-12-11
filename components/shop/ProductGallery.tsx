"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Galeria do produto: carrossel com snap (arrastar/deslizar) e, ao
 * clicar numa foto, lightbox em tela cheia com setas de navegação,
 * miniaturas, fechamento no fundo/Esc e zoom por clique na foto.
 */
export default function ProductGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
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
          : (cur + dir + images.length) % images.length,
      );
      setZoomed(false);
    },
    [images.length],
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

  if (images.length === 0) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-lg bg-slate-200 text-6xl">
        📦
      </div>
    );
  }

  return (
    <div>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
        {images.map((url, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ampliar foto ${i + 1}`}
            className="w-full shrink-0 cursor-zoom-in snap-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`${title} — foto ${i + 1}`}
              className="max-h-96 w-full rounded-lg object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <p className="mt-1 text-center text-xs text-slate-400">
          Arraste para ver as {images.length} fotos
        </p>
      )}

      {open !== null && (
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
              {open + 1} / {images.length}
            </span>
            <span className="hidden text-xs text-white/60 sm:block">
              Clique na foto para dar zoom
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
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Foto anterior"
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl leading-none text-white transition hover:bg-white/20"
              >
                ‹
              </button>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[open]}
              alt={`${title} — foto ${open + 1}`}
              onClick={() => setZoomed((z) => !z)}
              className={`max-h-full max-w-full rounded-lg object-contain transition-transform duration-200 ${
                zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
              }`}
            />
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Próxima foto"
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl leading-none text-white transition hover:bg-white/20"
              >
                ›
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex justify-center gap-2 overflow-x-auto px-4 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  className={`shrink-0 rounded-md ring-2 transition ${
                    i === open
                      ? "ring-amber-400"
                      : "opacity-60 ring-transparent hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt=""
                    className="h-14 w-14 rounded-md object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
