import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { runSyncNow } from "@/lib/sync/actions";

export const dynamic = "force-dynamic";

export default async function SyncPage({
  searchParams,
}: {
  searchParams: { ok?: string; pagos?: string; cancelados?: string; alertas?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "SINCRONIZACAO")) return <AccessDenied />;

  const [logs, suppliers, staleCount] = await Promise.all([
    db.integrationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.supplier.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    db.marketplaceProduct.count({
      where: {
        status: "ACTIVE",
        OR: [
          { lastCheckedAt: null },
          { lastCheckedAt: { lt: new Date(Date.now() - 7 * 24 * 3600 * 1000) } },
        ],
      },
    }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Sincronização</h1>

      {searchParams.ok !== undefined && (
        <p className="mb-4 rounded bg-green-50 px-4 py-2 text-sm text-green-700">
          Sincronização concluída: {searchParams.ok} pagamento(s)
          reconciliado(s), {searchParams.pagos} confirmado(s),{" "}
          {searchParams.cancelados} pedido(s) vencido(s) cancelado(s),{" "}
          {searchParams.alertas} alerta(s) gerado(s). ✅
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-2 font-semibold text-[#0b1f3a]">O que a sincronização faz</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
            <li>Reconsulta o PagBank para todos os pagamentos pendentes e confirma os que foram pagos.</li>
            <li>Cancela pedidos Pix vencidos sem cobrança, devolvendo estoque e cupom.</li>
            <li>Alerta produtos ativos sem conferência de preço/estoque há mais de 7 dias ({staleCount} agora).</li>
            <li>Catálogo e preços dos fornecedores entram quando os conectores autorizados forem ativados (Etapa 5) — nada é simulado.</li>
          </ul>
          <form action={runSyncNow} className="mt-4">
            <button
              type="submit"
              className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
            >
              Sincronizar agora
            </button>
          </form>
          <p className="mt-3 text-xs text-slate-400">
            A mesma rotina roda sozinha a cada 6 horas pelo endpoint
            protegido /api/cron/sync.
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Fornecedores</h2>
          <ul className="divide-y text-sm">
            {suppliers.map((s) => (
              <li key={s.id} className="py-2">
                <p className="font-medium">{s.name}</p>
                <p className="text-xs text-slate-500">
                  {s.integrationMode} · {s._count.products} produto(s) · última
                  sincronização:{" "}
                  {s.lastSyncAt
                    ? s.lastSyncAt.toLocaleString("pt-BR")
                    : "nunca"}
                  {s.lastError ? ` · erro: ${s.lastError}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">Registro de integrações</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum registro ainda.</p>
        ) : (
          <ul className="divide-y text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-3 py-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    l.level === "WARN" || l.level === "ERROR"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {l.scope}
                </span>
                <span className="min-w-0 flex-1">{l.message}</span>
                <span className="text-slate-400">
                  {l.createdAt.toLocaleString("pt-BR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
