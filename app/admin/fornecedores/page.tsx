import Link from "next/link";

import { db } from "@/lib/db";
import { toggleSupplier } from "@/lib/suppliers/actions";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  MARKETPLACE: "Marketplace",
  DIRECT: "Direto",
  PARTNER: "Parceiro",
};

const MODE_LABEL: Record<string, string> = {
  AFFILIATE: "Afiliado",
  MANUAL: "Manual",
  API_CATALOG: "API — catálogo",
  API_FULL: "API — completa",
};

function connectionStatus(s: {
  lastError: string | null;
  lastSyncAt: Date | null;
  integrationMode: string;
}): { text: string; cls: string } {
  if (s.lastError)
    return { text: "Erro de integração", cls: "bg-red-100 text-red-700" };
  if (s.integrationMode === "MANUAL" || s.integrationMode === "AFFILIATE")
    return { text: "Sem API (manual/afiliado)", cls: "bg-slate-100 text-slate-600" };
  if (s.lastSyncAt) return { text: "Conectado", cls: "bg-green-100 text-green-700" };
  return { text: "Nunca sincronizado", cls: "bg-amber-100 text-amber-700" };
}

export default async function SuppliersPage() {
  const suppliers = await db.supplier.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#0b1f3a]">Fornecedores</h1>
        <Link
          href="/admin/fornecedores/novo"
          className="rounded bg-amber-500 px-4 py-2 font-semibold text-[#0b1f3a] hover:bg-amber-400"
        >
          + Novo fornecedor
        </Link>
      </div>

      {suppliers.length === 0 ? (
        <div className="rounded-xl bg-white p-6 text-slate-500 shadow">
          Nenhum fornecedor cadastrado ainda. Clique em “Novo fornecedor”
          para cadastrar o primeiro.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Integração</th>
                <th className="px-4 py-3">Status da conexão</th>
                <th className="px-4 py-3">Última sincronização</th>
                <th className="px-4 py-3">Produtos</th>
                <th className="px-4 py-3">Ativo</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => {
                const st = connectionStatus(s);
                return (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3">{KIND_LABEL[s.kind]}</td>
                    <td className="px-4 py-3">{MODE_LABEL[s.integrationMode]}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${st.cls}`}
                      >
                        {st.text}
                      </span>
                      {s.lastError && (
                        <p className="mt-1 max-w-[220px] truncate text-xs text-red-600" title={s.lastError}>
                          {s.lastError}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {s.lastSyncAt
                        ? s.lastSyncAt.toLocaleString("pt-BR")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">{s._count.products}</td>
                    <td className="px-4 py-3">
                      <form action={toggleSupplier}>
                        <input type="hidden" name="id" value={s.id} />
                        <input
                          type="hidden"
                          name="active"
                          value={s.active ? "false" : "true"}
                        />
                        <button
                          type="submit"
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            s.active
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {s.active ? "Ativo" : "Inativo"}
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/fornecedores/${s.id}`}
                        className="font-medium text-amber-600 hover:text-amber-500"
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
