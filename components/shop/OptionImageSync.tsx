"use client";

import { useEffect } from "react";

/**
 * Liga os seletores de variação/cor à galeria: quando o cliente clica
 * numa opção que tem foto própria (mapa vindo do fornecedor), a galeria
 * rola até a foto daquela cor/modelo. Os rádios são inputs comuns do
 * formulário da página; este componente só escuta o evento "change".
 */
export default function OptionImageSync({
  variants,
  colors,
}: {
  variants: Record<string, string>;
  colors: Record<string, string>;
}) {
  useEffect(() => {
    const show = (url: string | undefined) => {
      if (!url) return;
      const root = document.getElementById("product-gallery");
      if (!root) return;
      const target = root.querySelector<HTMLElement>(
        `[data-src="${CSS.escape(url)}"]`,
      );
      target?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    };
    const onChange = (e: Event) => {
      const input = e.target as HTMLInputElement | null;
      if (!input || input.tagName !== "INPUT") return;
      if (input.name === "variant") show(variants[input.value]);
      else if (input.name === "color") show(colors[input.value]);
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, [variants, colors]);

  return null;
}
