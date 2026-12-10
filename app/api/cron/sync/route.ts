import { NextResponse } from "next/server";

import { runAutomation } from "@/lib/automation/run";

/**
 * Endpoint da rotina automática (Automação Inteligente, Etapa A).
 * Protegido por CRON_SECRET (cabeçalho x-cron-secret). Sem o segredo
 * configurado, responde 503 — a automação nunca roda aberta.
 * A rotina registra cada execução (AutomationRun) e respeita a
 * configuração do painel (ativada/desativada e trava anti-duplicidade).
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { message: "CRON_SECRET nao configurado" },
      { status: 503 },
    );
  }
  if (request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json({ message: "unauthorized" }, { status: 401 });
  }
  try {
    const automation = await runAutomation("CRON");
    return NextResponse.json({
      ok: true,
      automation: {
        skipped: automation.skipped,
        reason: automation.reason,
        runId: automation.runId,
        status: automation.status,
        suppliersConnected: automation.suppliersConnected,
      },
      result: automation.sync ?? null,
    });
  } catch (error) {
    console.error("cron automation error", error);
    return NextResponse.json({ message: "automation failed" }, { status: 500 });
  }
}
