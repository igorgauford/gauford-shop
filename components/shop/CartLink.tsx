import Link from "next/link";

import { cartCount, readCart } from "@/lib/cart";

/** Link do carrinho com a contagem de itens (lê o cookie no servidor). */
export default function CartLink() {
  const count = cartCount(readCart());
  return (
    <Link
      href="/carrinho"
      className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
    >
      🛒 Carrinho{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
