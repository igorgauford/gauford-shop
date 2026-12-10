import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { pagbankEnv } from "@/lib/payment/pagbank";
import { runSyncNow } from "@/lib/sync/actions";

export const dynamic = "force-dynamic";

export default async function AutomationsPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "AUTOMACOES")) return <AccessDenied />;

  const [lastSync, pendingPayments, pricing, lastCheck, paidAwaiting] =
    await Promise.all([
      db.integrationLog.findFirst({
        where: { scope: "sync", message: { startsWith: "Sincronização executada" } },
        orderBy: { createdAt: "desc" },
      }),
      db.payment.count({ where: { status: "PENDING" } }),
      db.pricingConfig.findUnique({ where: { id: 1 } }),
      db.integrationLog.findFirst({
        where: { scope: "automation" },
        orderBy: { createdAt: "desc" },
      }),
      db.order.count({ where: { status: "PAID" } }),
    ]);

  const rows: { name: string; status: string; detail: string }[] = [
    {
      name: "Confirmação de pagamento (webhook PagBank)",
      status: "Ativa",
      detail:
        "O PagBank avisa e o sistema reconsulta a API antes de confirmar — o corpo do aviso nunca é confiado.",
    },
    {
      name: "Sincronização e conciliação automática",
      status: lastSync ? "Ativa" : "Aguardando primeira execução",
      detail: lastSync
        ? `Última execução: ${lastSync.createdAt.toLocaleString("pt-BR")} — ${lastSync.message}`
        : "Roda a cada 6 horas e também pelo botão abaixo.",
    },
    {
      name: "Cancelamento de Pix vencido",
      status: "Ativa",
      detail:
        "Pedidos Pix que vencem sem cobrança são cancelados na sincronização, com devolução de estoque e cupom.",
    },
    {
      name: "Verificação pós-pagamento",
      status: "Ativa",
      detail: lastCheck
        ? `${paidAwaiting} pedido(s) pago(s) aguardando compra no fornecedor. Última verificação registrada: ${lastCheck.createdAt.toLocaleString("pt-BR")} — ${lastCheck.message} Roda junto da sincronização (botão abaixo ou a cada 6h) e deixa alertas no histórico do fornecedor e em Sincronização.`
        : `${paidAwaiting} pedido(s) pago(s) aguardando compra no fornecedor. Confere disponibilidade, custo atual, margem e prazo de cada pedido pago e registra o veredito; roda junto da sincronização (botão abaixo ou a cada 6h).`,
    },
    {
      name: "Pausa automática por margem",
      status: pricing ? "Ativa" : "Sem configuração",
      detail: pricing
        ? `Margem mínima atual: ${pricing.minMarginPercent}% — produtos ativos abaixo disso pausam no recálculo de preços.`
        : "Configure em Precificação.",
    },
    {
      name: "Compra automática no fornecedor",
      status: "Não disponível",
      detail:
        "As APIs autorizadas dos marketplaces não permitem comprar em nome do cliente. Pedidos pagos entram na fila de processamento assistido em Pedidos — nada é fingido como automático.",
    },
    {
      name: "Ambiente PagBank",
      status: pagbankEnv() === "production" ? "Produção" : "Sandbox (testes)",
      detail:
        pagbankEnv() === "production"
          ? "Cobranças reais ativadas."
          : "Nenhuma cobrança real é feita enquanto estiver em sandbox.",
    },
  ];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Automações</h1>
      <div className="rounded-xl bg-white p-5 shadow">
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.name} className="py-3">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <p className="font-medium">{r.name}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    r.status === "Ativa"
                      ? "bg-green-100 text-green-700"
                      : r.status === "Não disponível"
                        ? "bg-slate-200 text-slate-600"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status}
                </span>
                <span className="text-sm text-slate-400">
                  {r.name.includes("pagamento") ? "" : ""}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{r.detail}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center gap-3 border-t pt-4">
          <form action={runSyncNow}>
            <button
              type="submit"
              className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
            >
              Executar sincronização agora
            </button>
          </form>
          <p className="text-sm text-slate-500">
            {pendingPayments} pagamento(s) pendente(s) neste momento.
          </p>
        </div>
      </div>
    </div>
  );
}
