import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { pagbankEnv } from "@/lib/payment/pagbank";
import { runSyncNow } from "@/lib/sync/actions";
import {
  runAutomationNow,
  saveAutomationConfig,
} from "@/lib/automation/actions";
import { getAutomationConfig } from "@/lib/automation/run";

export const dynamic = "force-dynamic";

export default async function AutomationsPage({
  searchParams,
}: {
  searchParams: { config?: string; exec?: string; motivo?: string; run?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "AUTOMACOES")) return <AccessDenied />;

  const [lastSync, pendingPayments, pricing, lastCheck, paidAwaiting, autoConfig, lastRuns, suppliers] =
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
      getAutomationConfig(),
      db.automationRun.findMany({
        orderBy: { startedAt: "desc" },
        take: 20,
      }),
      db.supplier.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          active: true,
          integrationMode: true,
          credentialsEnc: true,
          lastSyncAt: true,
          lastError: true,
        },
      }),
    ]);

  const lastRun = lastRuns[0];
  const lastCounts = (lastRun?.counts ?? {}) as Record<string, number>;
  const counterCards: { label: string; value: number }[] = [
    { label: "Produtos pesquisados", value: lastCounts.productsResearched ?? 0 },
    { label: "Produtos encontrados", value: lastCounts.productsFound ?? 0 },
    { label: "Produtos novos", value: lastCounts.productsNew ?? 0 },
    { label: "Produtos atualizados", value: lastCounts.productsUpdated ?? 0 },
    { label: "Produtos pausados", value: lastCounts.productsPaused ?? 0 },
    { label: "Preços alterados", value: lastCounts.priceChanged ?? 0 },
    { label: "Produtos rejeitados", value: lastCounts.productsRejected ?? 0 },
    { label: "Oportunidades", value: lastCounts.opportunities ?? 0 },
    { label: "Pagamentos confirmados", value: lastCounts.confirmedPaid ?? 0 },
    { label: "Erros de integração", value: lastCounts.syncErrors ?? 0 },
  ];
  const failedRuns = lastRuns.filter((r) => r.status === "ERROR");
  const nextRunAt = lastRun
    ? new Date(lastRun.startedAt.getTime() + autoConfig.intervalMinutes * 60_000)
    : null;
  const intervalLabel =
    autoConfig.intervalMinutes >= 60 && autoConfig.intervalMinutes % 60 === 0
      ? `${autoConfig.intervalMinutes / 60}h`
      : `${autoConfig.intervalMinutes} min`;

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
        : "Roda no intervalo configurado abaixo e também pelo botão de execução manual.",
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
        ? `${paidAwaiting} pedido(s) pago(s) aguardando compra no fornecedor. Última verificação registrada: ${lastCheck.createdAt.toLocaleString("pt-BR")} — ${lastCheck.message} Roda junto da rotina automática (botão abaixo ou no intervalo configurado) e deixa alertas no histórico do fornecedor e em Sincronização.`
        : `${paidAwaiting} pedido(s) pago(s) aguardando compra no fornecedor. Confere disponibilidade, custo atual, margem e prazo de cada pedido pago e registra o veredito; roda junto da rotina automática (botão abaixo ou no intervalo configurado).`,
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
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Automação Inteligente</h1>
      {searchParams.config === "salva" && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Configuração da automação salva.
        </p>
      )}
      {searchParams.exec === "ok" && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Execução manual concluída (nº {searchParams.run}).
        </p>
      )}
      {searchParams.exec === "ignorada" && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          Execução ignorada: {searchParams.motivo}
        </p>
      )}
      {searchParams.exec === "erro" && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          A execução falhou: {searchParams.motivo}
        </p>
      )}

      <section className="mb-6 rounded-xl bg-white p-5 shadow">
        <h2 className="font-semibold text-[#0b1f3a]">
          Automação Inteligente — configuração e execuções
        </h2>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
          <span>
            Situação:{" "}
            <strong className={autoConfig.enabled ? "text-emerald-700" : "text-red-600"}>
              {autoConfig.enabled ? "Ativada" : "Desativada"}
            </strong>
          </span>
          <span>
            Última execução:{" "}
            {lastRun
              ? `${lastRun.startedAt.toLocaleString("pt-BR")} (${lastRun.trigger === "MANUAL" ? "manual" : "agendada"}, ${lastRun.status})`
              : "ainda não executou"}
          </span>
          <span>
            Próxima execução estimada:{" "}
            {nextRunAt ? nextRunAt.toLocaleString("pt-BR") : "—"}
          </span>
        </div>

        <form
          action={saveAutomationConfig}
          className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={autoConfig.enabled}
              className="h-4 w-4"
            />
            Automação ativada
          </label>
          <label className="text-sm font-medium">
            Intervalo (minutos)
            <input
              type="number"
              name="intervalMinutes"
              min={15}
              max={1440}
              defaultValue={autoConfig.intervalMinutes}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium">
            Limite de produtos novos por execução
            <input
              type="number"
              name="maxNewPerRun"
              min={0}
              max={200}
              defaultValue={autoConfig.maxNewPerRun}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium">
            Publicação de produtos novos
            <select
              name="publishMode"
              defaultValue={autoConfig.publishMode}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            >
              <option value="DRAFT">Cadastrar como rascunho</option>
              <option value="AUTO">
                Publicar automaticamente (se passar nas validações)
              </option>
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
            >
              Salvar configuração
            </button>
          </div>
        </form>

        <div className="mt-4 flex items-center gap-3 border-t pt-4">
          <form action={runAutomationNow}>
            <button
              type="submit"
              className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
            >
              Executar automação agora
            </button>
          </form>
          <p className="text-sm text-slate-500">
            Intervalo atual: a cada {intervalLabel}. A rotina registra cada
            execução abaixo e nunca roda duas vezes ao mesmo tempo.
          </p>
        </div>

      </section>

      <section className="mb-6 rounded-xl bg-white p-5 shadow">
        <h2 className="font-semibold text-[#0b1f3a]">
          Última execução — contadores
        </h2>
        {lastRun ? (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {counterCards.map((c) => (
                <div key={c.label} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xl font-bold text-[#0b1f3a]">{c.value}</p>
                  <p className="text-xs text-slate-500">{c.label}</p>
                </div>
              ))}
            </div>
            {(lastCounts.suppliersConnected ?? 0) === 0 && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Pesquisa de produtos zerada: nenhum fornecedor autorizado
                está conectado. Os contadores de pesquisa, novos e
                oportunidades passam a contar quando a primeira integração
                autorizada entrar (Mercado Livre aguarda a revisão do app).
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            Nenhuma execução registrada ainda.
          </p>
        )}
      </section>

      <section className="mb-6 rounded-xl bg-white p-5 shadow">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-semibold text-[#0b1f3a]">Fornecedores conectados</h2>
          <a
            href="/admin/fornecedores"
            className="text-sm font-medium text-amber-600 hover:underline"
          >
            Gerenciar fornecedores
          </a>
          <span className="ml-auto text-sm text-slate-500">
            Margem mínima atual: {pricing ? `${pricing.minMarginPercent}%` : "—"}{" "}
            <a href="/admin/precificacao" className="font-medium text-amber-600 hover:underline">
              (ajustar em Precificação)
            </a>
          </span>
        </div>
        {suppliers.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Nenhum fornecedor cadastrado.
          </p>
        ) : (
          <ul className="mt-3 divide-y text-sm">
            {suppliers.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-3 py-2">
                <span className="font-medium">{f.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    !f.active
                      ? "bg-slate-200 text-slate-600"
                      : f.credentialsEnc
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {!f.active
                    ? "Inativo"
                    : f.credentialsEnc
                      ? "Conectado"
                      : "Sem credencial"}
                </span>
                <span className="text-slate-500">{f.integrationMode}</span>
                <span className="text-slate-500">
                  Última sincronização:{" "}
                  {f.lastSyncAt ? f.lastSyncAt.toLocaleString("pt-BR") : "nunca"}
                </span>
                {f.lastError && (
                  <span className="text-red-600">Erro: {f.lastError}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-6 rounded-xl bg-white p-5 shadow">
        <h2 className="font-semibold text-[#0b1f3a]">
          Histórico de execuções
          {failedRuns.length > 0 && (
            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
              {failedRuns.length} com falha
            </span>
          )}
        </h2>
        {lastRuns.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Nenhuma execução registrada.
          </p>
        ) : (
          <ul className="mt-3 divide-y text-sm">
            {lastRuns.map((r) => (
              <li
                key={r.id}
                className={`py-2 ${r.status === "ERROR" ? "rounded bg-red-50 px-2" : ""}`}
              >
                <span
                  className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    r.status === "OK"
                      ? "bg-emerald-100 text-emerald-800"
                      : r.status === "ERROR"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status}
                </span>
                <span className="font-medium">
                  nº {r.id} — {r.startedAt.toLocaleString("pt-BR")}
                </span>{" "}
                <span className="text-slate-500">
                  ({r.trigger === "MANUAL" ? "manual" : "agendada"}
                  {r.finishedAt
                    ? `, durou ${Math.max(1, Math.round((r.finishedAt.getTime() - r.startedAt.getTime()) / 1000))}s`
                    : ""}
                  )
                </span>
                {r.summary && <p className="mt-0.5 text-slate-600">{r.summary}</p>}
                {r.error && <p className="mt-0.5 text-red-600">{r.error}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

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
