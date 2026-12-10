"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { runAutomation } from "@/lib/automation/run";

function requireAutomations() {
  const session = getAdminSession();
  if (!session || !can(session.role, "AUTOMACOES")) {
    throw new Error("Acesso negado");
  }
  return session;
}

function clampInt(v: FormDataEntryValue | null, min: number, max: number, fb: number): number {
  const n = Math.trunc(Number(v));
  if (!Number.isFinite(n)) return fb;
  return Math.min(max, Math.max(min, n));
}

/** Salva a configuração da Automação Inteligente (singleton id=1). */
export async function saveAutomationConfig(formData: FormData) {
  requireAutomations();
  const enabled = formData.get("enabled") === "on";
  const intervalMinutes = clampInt(formData.get("intervalMinutes"), 15, 1440, 60);
  const maxNewPerRun = clampInt(formData.get("maxNewPerRun"), 0, 200, 20);
  const publishMode = formData.get("publishMode") === "AUTO" ? "AUTO" : "DRAFT";

  await db.automationConfig.upsert({
    where: { id: 1 },
    update: { enabled, intervalMinutes, maxNewPerRun, publishMode },
    create: { id: 1, enabled, intervalMinutes, maxNewPerRun, publishMode },
  });
  revalidatePath("/admin/automacoes");
  redirect("/admin/automacoes?config=salva");
}

/** Execução manual da rotina completa, pelo painel. */
export async function runAutomationNow() {
  requireAutomations();
  try {
    const r = await runAutomation("MANUAL");
    revalidatePath("/admin/automacoes");
    if (r.skipped) {
      redirect(
        `/admin/automacoes?exec=ignorada&motivo=${encodeURIComponent(r.reason || "")}`,
      );
    }
    redirect(`/admin/automacoes?exec=ok&run=${r.runId}&status=${r.status || "OK"}`);
  } catch (e) {
    // redirect() lança internamente; só tratamos erros reais da rotina.
    const digest = (e as { digest?: string } | null)?.digest || "";
    if (
      digest.startsWith("NEXT_REDIRECT") ||
      (e instanceof Error && e.message.startsWith("NEXT_REDIRECT"))
    ) {
      throw e;
    }
    redirect(
      `/admin/automacoes?exec=erro&motivo=${encodeURIComponent(
        e instanceof Error ? e.message.slice(0, 200) : "erro",
      )}`,
    );
  }
}
