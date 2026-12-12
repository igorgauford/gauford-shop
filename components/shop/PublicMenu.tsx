import Image from "next/image";
import Link from "next/link";

/**
 * Menu público ÚNICO da loja — exatamente os itens definidos pelo Igor,
 * nesta ordem. Usado na página inicial (ícones grandes) e no cabeçalho
 * de todas as páginas públicas (versão compacta).
 */
export interface MenuItem {
  key: string;
  title: string;
  img: string;
  href: string;
}

export const MENU_ITEMS: MenuItem[] = [
  { key: "inicio", title: "Início", img: "/kakele/menu2/inicio.png", href: "/" },
  { key: "loja", title: "Loja", img: "/kakele/menu2/loja.png", href: "/loja" },
  { key: "categorias", title: "Categorias", img: "/kakele/menu2/categorias.png", href: "/loja#categorias" },
  { key: "ofertas", title: "Ofertas", img: "/kakele/menu2/ofertas.png", href: "/loja?ofertas=1" },
  { key: "vendidos", title: "Hot", img: "/kakele/menu2/vendidos.png", href: "/loja?vendidos=1" },
  { key: "novidades", title: "Novidades", img: "/kakele/menu2/novidades.png", href: "/loja?novidades=1" },
  { key: "tesouros", title: "Tesouros", img: "/kakele/menu2/tesouros.png", href: "/loja?destaques=1" },
  { key: "games", title: "Games", img: "/kakele/menu2/games.png", href: "/loja?categoria=games" },
  { key: "conta", title: "Minha conta", img: "/kakele/menu2/conta.png", href: "/minha-conta" },
  { key: "pedidos", title: "Meus pedidos", img: "/kakele/menu2/pedidos.png", href: "/meus-pedidos" },
  { key: "suporte", title: "Suporte", img: "/kakele/menu2/suporte.png", href: "/suporte" },
];

export default function PublicMenu({ active }: { active?: string }) {
  return (
    <nav className="flex flex-wrap items-start justify-center gap-x-3 gap-y-2 sm:gap-x-4">
      {MENU_ITEMS.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className={`group flex w-14 flex-col items-center gap-1 sm:w-16 ${
            active === item.key ? "opacity-100" : "opacity-90 hover:opacity-100"
          }`}
        >
          <span
            className={`transition duration-300 group-hover:scale-110 ${
              active === item.key
                ? "scale-110 drop-shadow-[0_0_10px_rgba(245,197,66,0.65)]"
                : ""
            }`}
          >
            <Image unoptimized
              src={item.img}
              width={52}
              height={52}
              alt={item.title}
              className="h-11 w-11 object-contain sm:h-[52px] sm:w-[52px]"
            />
          </span>
          <span
            className={`whitespace-nowrap text-center text-[10px] font-semibold leading-tight sm:text-[11px] ${
              active === item.key ? "text-amber-400" : "text-slate-300 group-hover:text-white"
            }`}
          >
            {item.title}
          </span>
        </Link>
      ))}
    </nav>
  );
}
