import { db } from "@/lib/db";
import { runSync, type SyncResult } from "@/lib/sync/run";
import { scoreAllProducts } from "@/lib/scoring/run";

/**
 * Rotina da Automação Inteligente (Etapa A).
 *
 * Orquestra o trabalho periódico da loja com registro completo de cada
 * execução (AutomationRun): início, fim, duração, contadores e erros.
 * Proteções:
 *  - Se a automação estiver desativada, a execução agendada é ignorada
 *    (a manual, feita pelo administrador no painel, sempre roda).
 *  - Trava anti-duplicidade: se já existe uma execução em andamento há
 *    menos de 30 minutos, a nova é ignorada.
 *  - Recuperação: execuções "em andamento" há mais de 30 minutos são
 *    consideradas interrompidas e marcadas como erro antes de seguir.
 *
 * Etapas executadas hoje: a sincronização completa (conciliação de
 * pagamentos no PagBank, cancelamento de Pix vencido, alertas de
 * catálogo e verificação pós-pagamento). A pesquisa de produtos em
 * fornecedores entra na Etapa F e só roda com fonte autorizada
 * conectada — sem fonte, o contador fica zero e o resumo diz isso,
 * sem simular resultado.
 */

const STALE_RUN_MINUTES = 30;

export async function getAutomationConfig() {
  return db.automationConfig.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

export interface AutomationResult {
  skipped: boolean;
  reason?: string;
  runId?: number;
  status?: string;
  sync?: SyncResult;
  suppliersConnected: number;
}

export async function runAutomation(
  trigger: "CRON" | "MANUAL",
): Promise<AutomationResult> {
  const config = await getAutomationConfig();

  if (trigger === "CRON" && !config.enabled) {
    return {
      skipped: true,
      reason: "automação desativada pelo administrador",
      suppliersConnected: 0,
    };
  }

  const cutoff = new Date(Date.now() - STALE_RUN_MINUTES * 60_000);
  const running = await db.automationRun.findFirst({
    where: { status: "RUNNING", startedAt: { gt: cutoff } },
    orderBy: { startedAt: "desc" },
  });
  if (running) {
    return {
      skipped: true,
      reason: `execução nº ${running.id} ainda em andamento`,
      runId: running.id,
      suppliersConnected: 0,
    };
  }
  // Recuperação após falha: fecha execuções travadas antigas.
  await db.automationRun.updateMany({
    where: { status: "RUNNING", startedAt: { lte: cutoff } },
    data: {
      status: "ERROR",
      finishedAt: new Date(),
      error: "Execução interrompida; recuperada na rotina seguinte.",
    },
  });

  const run = await db.automationRun.create({
    data: { trigger, status: "RUNNING" },
  });
  const startedAt = Date.now();

  try {
    const sync = await runSync();

    // Pontuação de oportunidades (Etapa C). Falha aqui não derruba a
    // rotina: fica registrada nos contadores e no resumo.
    let scored = 0;
    let opportunities = 0;
    let scoringFailed = false;
    try {
      const sc = await scoreAllProducts();
      scored = sc.scored;
      opportunities = sc.opportunities;
    } catch {
      scoringFailed = true;
    }

    // Fornecedores com integração autorizada de consulta e credencial:
    // são as únicas fontes que o robô de pesquisa poderá usar (Etapa F).
    const suppliersConnected = await db.supplier.count({
      where: {
        active: true,
        integrationMode: { in: ["API_CATALOG", "API_FULL"] },
        credentialsEnc: { not: null },
      },
    });

    const counts = {
      reconciled: sync.reconciled,
      confirmedPaid: sync.confirmedPaid,
      cancelledExpired: sync.cancelledExpired,
      staleAlerts: sync.staleAlerts,
      postPaymentChecked: sync.postPaymentChecked,
      postPaymentAlerts: sync.postPaymentAlerts,
      syncErrors: sync.errors.length,
      suppliersConnected,
      productsResearched: 0,
      productsFound: 0,
      productsNew: 0,
      productsUpdated: 0,
      productsPaused: 0,
      priceChanged: 0,
      productsRejected: 0,
      productsScored: scored,
      opportunities,
      scoringErrors: scoringFailed ? 1 : 0,
      durationMs: Date.now() - startedAt,
    };
    const summary =
      `Conciliação: ${sync.confirmedPaid} pagamento(s) confirmado(s), ` +
      `${sync.cancelledExpired} Pix vencido(s) cancelado(s), ` +
      `${sync.staleAlerts} alerta(s) de catálogo, ` +
      `${sync.postPaymentAlerts} alerta(s) pós-pagamento. ` +
      (suppliersConnected === 0
        ? "Pesquisa de produtos: nenhum fornecedor autorizado conectado."
        : `Pesquisa de produtos: ${suppliersConnected} fornecedor(es) conectado(s).`) +
      ` Pontuação: ${scored} produto(s) avaliados, ${opportunities} oportunidade(s) boa(s) ou excelente(s).` +
      (scoringFailed ? " A pontuação falhou nesta execução." : "");

    const status = sync.errors.length > 0 ? "ERROR" : "OK";
    await db.automationRun.update({
      where: { id: run.id },
      data: {
        status,
        finishedAt: new Date(),
        summary,
        counts,
        error:
          sync.errors.length > 0
            ? sync.errors.join(" | ").slice(0, 1000)
            : null,
      },
    });
    return { skipped: false, runId: run.id, status, sync, suppliersConnected };
  } catch (e) {
    await db.automationRun.update({
      where: { id: run.id },
      data: {
        status: "ERROR",
        finishedAt: new Date(),
        error: (e instanceof Error ? e.message : "erro desconhecido").slice(
          0,
          1000,
        ),
      },
    });
    throw e;
  }
}
