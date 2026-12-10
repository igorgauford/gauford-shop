"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminRole } from "@prisma/client";

import { can, type AdminArea } from "@/lib/permissions";

interface NavItem {
  href: string;
  label: string;
  area: AdminArea;
  exact?: boolean;
  /** Só entra no menu quando a página existe e funciona (sem links mortos). */
  ready?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const GROUPS: NavGroup[] = [
  {
    title: "Gerenciamento",
    items: [
      { href: "/admin", label: "Dashboard", area: "DASHBOARD", exact: true, ready: true },
      { href: "/admin/pedidos", label: "Pedidos", area: "PEDIDOS", ready: true },
      { href: "/admin/produtos", label: "Produtos", area: "PRODUTOS", ready: true },
      { href: "/admin/categorias", label: "Categorias", area: "CATEGORIAS", ready: true },
      { href: "/admin/clientes", label: "Clientes", area: "CLIENTES", ready: true },
    ],
  },
  {
    title: "Marketplace",
    items: [
      { href: "/admin/fornecedores", label: "Fornecedores", area: "FORNECEDORES", ready: true },
      { href: "/admin/importar", label: "Importar produtos", area: "IMPORTAR", ready: true },
      { href: "/admin/sincronizacao", label: "Sincronização", area: "SINCRONIZACAO", ready: true },
      { href: "/admin/entregas", label: "Entregas e rastreamento", area: "ENTREGAS", ready: true },
    ],
  },
  {
    title: "Financeiro",
    items: [
      { href: "/admin/financeiro", label: "Financeiro", area: "FINANCEIRO", ready: true },
      { href: "/admin/relatorios", label: "Lucros e relatórios", area: "FINANCEIRO", ready: true },
      { href: "/admin/pagamentos", label: "Pagamentos", area: "FINANCEIRO", ready: true },
      { href: "/admin/precificacao", label: "Precificação", area: "PRECIFICACAO", ready: true },
    ],
  },
  {
    title: "Configurações",
    items: [
      { href: "/admin/automacoes", label: "Automação Inteligente", area: "AUTOMACOES", ready: true },
      { href: "/admin/marketing", label: "Marketing e cupons", area: "MARKETING", ready: true },
      { href: "/admin/atendimento", label: "Atendimento", area: "ATENDIMENTO", ready: true },
      { href: "/admin/seguranca", label: "Segurança e permissões", area: "SEGURANCA", ready: true },
      { href: "/admin/configuracoes", label: "Configurações gerais", area: "CONFIGURACOES" },
    ],
  },
];

const ROLE_LABEL: Record<AdminRole, string> = {
  ADMINISTRADOR: "Administrador",
  GERENTE: "Gerente",
  ATENDIMENTO: "Atendimento",
  OPERADOR: "Operador",
};

export default function AdminShell({
  email,
  role,
  children,
}: {
  email: string;
  role: AdminRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.ready && can(role, i.area)),
  })).filter((g) => g.items.length > 0);

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  }

  const nav = (vertical: boolean) => (
    <nav className={vertical ? "space-y-5" : "flex gap-5 overflow-x-auto"}>
      {groups.map((g) => (
        <div key={g.title} className={vertical ? "" : "min-w-max"}>
          <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {g.title}
          </p>
          <ul className={vertical ? "mt-1 space-y-0.5" : "mt-1 flex gap-1"}>
            {g.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block rounded px-2 py-1.5 text-sm transition-colors ${
                    isActive(item)
                      ? "bg-amber-500 font-semibold text-[#0b1f3a]"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-[#0b1f3a] p-4 text-white lg:flex">
        <Link href="/admin" className="text-lg font-bold tracking-wide">
          GAUFORD <span className="text-amber-400">Painel</span>
        </Link>
        <p className="mb-5 mt-1 truncate text-xs text-slate-300">
          {email} · {ROLE_LABEL[role]}
        </p>
        <div className="flex-1 overflow-y-auto">{nav(true)}</div>
        <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3 text-sm">
          <Link href="/" className="text-slate-300 hover:text-white">
            Ver loja
          </Link>
          <form action="/api/admin/logout" method="post" className="ml-auto">
            <button
              type="submit"
              className="rounded bg-amber-500 px-3 py-1 font-semibold text-[#0b1f3a] hover:bg-amber-400"
            >
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Topo (mobile) */}
      <div className="bg-[#0b1f3a] p-3 text-white lg:hidden">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="font-bold tracking-wide">
            GAUFORD <span className="text-amber-400">Painel</span>
          </Link>
          <span className="truncate text-xs text-slate-300">
            {ROLE_LABEL[role]}
          </span>
          <form action="/api/admin/logout" method="post" className="ml-auto">
            <button
              type="submit"
              className="rounded bg-amber-500 px-3 py-1 text-sm font-semibold text-[#0b1f3a]"
            >
              Sair
            </button>
          </form>
        </div>
        <div className="mt-3">{nav(false)}</div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
