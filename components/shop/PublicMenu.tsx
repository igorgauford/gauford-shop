import Link from "next/link";
import {
  ChevronRight,
  Flame,
  Gamepad2,
  Gem,
  Headphones,
  Home,
  LayoutGrid,
  Package,
  ShoppingBag,
  Sparkles,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";

/**
 * Menu público ÚNICO da loja — itens, ordem, títulos e descrições
 * definidos pelo Igor (prints de 2026-12-10). Ícones de linha, sempre
 * acesos, sem animação de pulsar.
 */
export interface MenuItem {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
}

export const MENU_ITEMS: MenuItem[] = [
  { key: "inicio", title: "Início", subtitle: "Página principal", href: "/", icon: Home },
  { key: "loja", title: "Todos os produtos", subtitle: "Catálogo completo", href: "/loja", icon: ShoppingBag },
  { key: "categorias", title: "Categorias", subtitle: "Produtos separados por tipo", href: "/loja", icon: LayoutGrid },
  { key: "ofertas", title: "Ofertas", subtitle: "Promoções e descontos", href: "/loja?ofertas=1", icon: Flame },
  { key: "vendidos", title: "Mais vendidos", subtitle: "Produtos populares", href: "/loja?vendidos=1", icon: Star },
  { key: "novidades", title: "Novidades", subtitle: "Produtos recém-adicionados", href: "/loja?novidades=1", icon: Sparkles },
  { key: "tesouros", title: "Tesouros", subtitle: "Itens especiais", href: "/loja?destaques=1", icon: Gem },
  { key: "games", title: "Games", subtitle: "Produtos e serviços de jogos", href: "/loja?categoria=games", icon: Gamepad2 },
  { key: "conta", title: "Minha conta", subtitle: "Perfil e dados pessoais", href: "/minha-conta", icon: User },
  { key: "pedidos", title: "Meus pedidos", subtitle: "Compras e rastreamento", href: "/meus-pedidos", icon: Package },
  { key: "suporte", title: "Atendimento", subtitle: "Ajuda e suporte", href: "/suporte", icon: Headphones },
];

/** Versão compacta do menu, usada no cabeçalho das páginas públicas. */
export default function PublicMenu({ active }: { active?: string }) {
  return (
    <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      {MENU_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${
              isActive ? "text-amber-400" : "text-slate-200 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} />
            <span className="whitespace-nowrap">{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Lista completa do menu, igual aos prints: ícone, título, descrição e seta. */
export function MenuList({ active }: { active?: string }) {
  return (
    <section className="w-full max-w-2xl px-4 pb-10">
      <h2 className="pb-2 text-center text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
        Menu da loja
      </h2>
      <nav className="divide-y divide-white/10 border-y border-white/10">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              className="group flex items-center gap-4 py-4"
            >
              <Icon
                className={`h-7 w-7 shrink-0 ${isActive ? "text-amber-400" : "text-white"}`}
                strokeWidth={1.8}
              />
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-lg font-bold leading-tight ${
                    isActive ? "text-amber-400" : "text-white"
                  }`}
                >
                  {item.title}
                </span>
                <span className="block truncate text-sm text-slate-400">
                  {item.subtitle}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
