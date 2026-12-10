import Link from "next/link";

export default function ShopHeader({
  active,
}: {
  active?: "loja" | "conta" | "pedidos" | "suporte" | "eventos";
}) {
  const link = (key: string) =>
    `text-sm ${active === key ? "font-semibold text-amber-400" : "text-slate-300 hover:text-white"}`;
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4">
      <Link href="/" className="font-bold tracking-wide">
        GAUFORD <span className="text-amber-400">SHOP</span>
      </Link>
      <nav className="ml-auto flex flex-wrap gap-x-4 gap-y-1">
        <Link href="/loja" className={link("loja")}>
          Loja
        </Link>
        <Link href="/coins" className="text-sm text-slate-300 hover:text-white">
          Coins
        </Link>
        <Link href="/meus-pedidos" className={link("pedidos")}>
          Meus pedidos
        </Link>
        <Link href="/minha-conta" className={link("conta")}>
          Minha conta
        </Link>
        <Link href="/eventos" className={link("eventos")}>
          Eventos
        </Link>
        <Link href="/suporte" className={link("suporte")}>
          Suporte
        </Link>
      </nav>
    </header>
  );
}
