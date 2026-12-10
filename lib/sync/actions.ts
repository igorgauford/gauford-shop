"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { runSync } from "@/lib/sync/run";

export async function runSyncNow() {
  const session = getAdminSession();
  if (!session || !can(session.role, "SINCRONIZACAO")) {
    throw new Error("Acesso negado");
  }
  const r = await runSync();
  revalidatePath("/admin/sincronizacao");
  revalidatePath("/admin/automacoes");
  redirect(
    `/admin/sincronizacao?ok=${r.reconciled}&pagos=${r.confirmedPaid}&cancelados=${r.cancelledExpired}&alertas=${r.staleAlerts}`,
  );
}
