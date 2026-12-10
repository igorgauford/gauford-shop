import { cookies } from "next/headers";

export type CartItem = { productId: number; qty: number };

const COOKIE = "gauford_cart";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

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
      .map((i) => ({
        productId: Math.trunc(i.productId),
        qty: Math.min(99, Math.max(1, Math.trunc(i.qty))),
      }));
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
