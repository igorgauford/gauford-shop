import Link from "next/link";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { importFromUrl } from "@/lib/importer/actions";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

export default async function ImportPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "IMPORTAR")) return <AccessDenied />;

  const [suppliers, drafts] = await Promise.all([
    db.supplier.findMany({ orderBy: { name: "asc" } }),
    db.marketplaceProduct.findMany({
      where: { status: "DRAFT" },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { supplier: true },
    }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Importar produtos
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <form action={importFromUrl} className="h-fit rounded-xl bg-white p-5 shadow">
          <h2 className="mb-1 font-semibold text-[#0b1f3a]">Importar por link</h2>
          <p className="mb-4 text-sm text-slate-500">
            Cole o link do produto no fornecedor. A importação cria um{" "}
            <strong>rascunho</strong> — a gente não copia dados de sites de
            terceiros automaticamente. Você completa título, custo, preço e
            margem no cadastro do produto, com a precificação calculando o
            preço sugerido.
          </p>
          <div className="space-y-3">
            <label className="block text-sm font-medium">
              Fornecedor
              <select name="supplierId" required className={inputCls} defaultValue="">
                <option value="" disabled>
                  Selecione…
                </option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Link do produto
              <input
                name="sourceUrl"
                type="url"
                required
                className={inputCls}
                placeholder="https://…"
              />
            </label>
          </div>
          <button
            type="submit"
            className="mt-4 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
          >
            Importar como rascunho
          </button>
          {suppliers.length === 0 && (
            <p className="mt-3 text-sm text-amber-700">
              Cadastre um fornecedor antes de importar.
            </p>
          )}
        </form>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Rascunhos recentes aguardando completar
          </h2>
          {drafts.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum rascunho pendente.</p>
          ) : (
            <ul className="divide-y text-sm">
              {drafts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="text-xs text-slate-500">
                      {p.supplier.name} · {p.createdAt.toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <Link
                    href={`/admin/produtos/${p.id}`}
                    className="ml-auto text-amber-700 underline"
                  >
                    Completar
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
