"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { encryptText } from "@/lib/suppliers/crypto";
import type { IntegrationMode, SupplierKind } from "@prisma/client";

function requireAdmin() {
  const session = getAdminSession();
  if (!session || !can(session.role, "FORNECEDORES")) {
    throw new Error("Não autorizado");
  }
}

function parseReaisToCents(value: string): number | null {
  const v = value.trim().replace(/\./g, "").replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  if (Number.isNaN(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Cria ou atualiza um fornecedor (formulário do painel). */
export async function saveSupplier(formData: FormData) {
  requireAdmin();

  const idRaw = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  if (!name) throw new Error("Nome do fornecedor é obrigatório");

  const kind = String(formData.get("kind") || "MARKETPLACE") as SupplierKind;
  const integrationMode = String(
    formData.get("integrationMode") || "MANUAL",
  ) as IntegrationMode;
  const baseUrl = String(formData.get("baseUrl") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const marginRaw = String(formData.get("marginPercent") || "").trim();
  const marginPercent = marginRaw
    ? Number(marginRaw.replace(",", "."))
    : null;
  const fixedFeeCents = parseReaisToCents(
    String(formData.get("fixedFee") || ""),
  );
  const dispatchRaw = Number(String(formData.get("dispatchDays") || "2"));
  const dispatchDays = Number.isFinite(dispatchRaw)
    ? Math.max(0, Math.min(30, Math.trunc(dispatchRaw)))
    : 2;
  const UFS = new Set([
    "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA",
    "PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX",
  ]);
  const originRaw = String(formData.get("originUf") || "SP").toUpperCase();
  const originUf = UFS.has(originRaw) ? originRaw : "SP";
  const active = formData.get("active") === "on";

  const credentials = String(formData.get("credentials") || "").trim();
  const data: Record<string, unknown> = {
    name,
    kind,
    integrationMode,
    baseUrl,
    notes,
    marginPercent:
      marginPercent !== null && !Number.isNaN(marginPercent)
        ? marginPercent
        : null,
    fixedFeeCents,
    dispatchDays,
    originUf,
    active,
  };
  // Credenciais só são regravadas se o campo vier preenchido;
  // em branco mantém as já salvas. Sempre criptografadas.
  if (credentials) {
    data.credentialsEnc = encryptText(credentials);
  }

  if (idRaw) {
    const id = Number(idRaw);
    await db.supplier.update({ where: { id }, data });
    await db.integrationLog.create({
      data: {
        supplierId: id,
        scope: "supplier",
        level: "INFO",
        message: `Fornecedor "${name}" atualizado pelo painel.`,
      },
    });
  } else {
    const created = await db.supplier.create({ data: data as never });
    await db.integrationLog.create({
      data: {
        supplierId: created.id,
        scope: "supplier",
        level: "INFO",
        message: `Fornecedor "${name}" cadastrado pelo painel.`,
      },
    });
  }

  revalidatePath("/admin/fornecedores");
  redirect("/admin/fornecedores");
}

export async function toggleSupplier(formData: FormData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Fornecedor inválido");
  await db.supplier.update({ where: { id }, data: { active } });
  revalidatePath("/admin/fornecedores");
}
