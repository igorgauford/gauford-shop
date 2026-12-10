import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#0b1f3a] text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/admin" className="text-lg font-bold tracking-wide">
            GAUFORD <span className="text-amber-400">Painel</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/admin" className="hover:text-amber-300">
              Visão geral
            </Link>
            <Link href="/admin/fornecedores" className="hover:text-amber-300">
              Fornecedores
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">
              Ver loja
            </Link>
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="rounded bg-amber-500 px-3 py-1 font-semibold text-[#0b1f3a] hover:bg-amber-400"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
