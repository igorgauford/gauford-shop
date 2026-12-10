import Link from "next/link";

import PublicMenu from "@/components/shop/PublicMenu";
import CartLink from "@/components/shop/CartLink";

/**
 * Cabeçalho único das páginas públicas: marca + o menu público oficial.
 * (Os cabeçalhos antigos de texto foram removidos.)
 */
export default function ShopHeader({ active }: { active?: string }) {
  return (
    <header className="mx-auto max-w-6xl px-4 py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="text-lg font-bold tracking-wide">
          GAUFORD <span className="text-amber-400">SHOP</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <PublicMenu active={active} />
          <CartLink />
        </div>
      </div>
    </header>
  );
}
