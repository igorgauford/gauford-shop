import Link from "next/link";

import { readCart } from "@/lib/cart";
import { db } from "@/lib/db";

/**
 * Link do carrinho com ícone pixel art e a contagem de itens.
 * A contagem considera SOMENTE produtos ACTIVE (compráveis agora):
 * itens de produtos que saíram de estoque continuam no cookie, mas
 * não aparecem na página do carrinho — contar eles aqui fazia o selo
 * mostrar itens num carrinho "vazio" (bug corrigido em 2026-12-11).
 */
export default async function CartLink() {
  const items = readCart();
  let count = 0;
  if (items.length > 0) {
    const active = await db.marketplaceProduct.findMany({
      where: {
        id: { in: items.map((i) => i.productId) },
        status: "ACTIVE",
      },
      select: { id: true },
    });
    const ok = new Set(active.map((p) => p.id));
    count = items
      .filter((i) => ok.has(i.productId))
      .reduce((acc, i) => acc + i.qty, 0);
  }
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
