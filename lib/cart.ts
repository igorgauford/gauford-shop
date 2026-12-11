import { cookies } from "next/headers";

export type CartItem = {
  productId: number;
  qty: number;
  variant?: string;
  color?: string;
};

const COOKIE = "gauford_cart";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

/** Normaliza o JSON de variantes de um produto em lista de tamanhos. */
export function parseVariants(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

/** Normaliza o JSON de cores de um produto em lista de cores. */
export function parseColors(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

export type OptionImages = {
  variants: Record<string, string>;
  colors: Record<string, string>;
};

/**
 * Normaliza o JSON de fotos por opção do produto:
 * { variants: { "Rótulo": "url" }, colors: { "Cor": "url" } }.
 * Usado para a galeria mostrar a foto da cor/modelo clicado.
 */
export function parseOptionImages(raw: unknown): OptionImages {
  const out: OptionImages = { variants: {}, colors: {} };
  if (!raw || typeof raw !== "object") return out;
  const src = raw as Record<string, unknown>;
  for (const key of ["variants", "colors"] as const) {
    const group = src[key];
    if (!group || typeof group !== "object") continue;
    for (const [label, url] of Object.entries(
      group as Record<string, unknown>,
    )) {
      if (typeof url === "string" && url.length > 0 && label.trim()) {
        out[key][label.trim()] = url;
      }
    }
  }
  return out;
}

/** Lê o carrinho do cookie (somente servidor). */
export function readCart(): CartItem[] {
  try {
    const raw = cookies().get(COOKIE)?.value;
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (i): i is CartItem =>
          typeof i === "object" &&
          i !== null &&
          Number.isFinite((i as CartItem).productId) &&
          Number.isFinite((i as CartItem).qty),
      )
      .map((i) => {
        const variant =
          typeof i.variant === "string" && i.variant.trim()
            ? i.variant.trim().slice(0, 40)
            : undefined;
        const color =
          typeof i.color === "string" && i.color.trim()
            ? i.color.trim().slice(0, 40)
            : undefined;
        return {
          productId: Math.trunc(i.productId),
          qty: Math.min(99, Math.max(1, Math.trunc(i.qty))),
          ...(variant ? { variant } : {}),
          ...(color ? { color } : {}),
        };
      });
  } catch {
    return [];
  }
}

/** Grava o carrinho no cookie (somente em server actions/route handlers). */
export function writeCart(items: CartItem[]) {
  if (items.length === 0) {
    cookies().set(COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return;
  }
  cookies().set(COOKIE, JSON.stringify(items), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((acc, i) => acc + i.qty, 0);
}
