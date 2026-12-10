import Link from "next/link";

import { cartCount, readCart } from "@/lib/cart";

/** Link do carrinho com ícone pixel art e a contagem de itens (lê o cookie no servidor). */
export default function CartLink() {
  const count = cartCount(readCart());
  return (
    <Link
      href="/carrinho"
      className="flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-2 pr-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
    >
      <img
        src="/kakele/menu2/carrinho.png"
        alt="Carrinho"
        className="h-7 w-7"
      />
      Carrinho
      {count > 0 && (
        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-[#0b1f3a]">
          {count}
        </span>
      )}
    </Link>
  );
}
