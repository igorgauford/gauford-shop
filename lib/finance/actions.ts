"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

/** Lança uma despesa operacional manual no livro (sai do lucro realizado). */
export async function addExpense(formData: FormData) {
  const session = getAdminSession();
  if (!session || !can(session.role, "FINANCEIRO")) {
    throw new Error("Acesso negado");
  }
  const description = String(formData.get("description") || "").trim();
  const raw = String(formData.get("amount") || "").trim().replace(/\./g, "").replace(",", ".");
  const value = Number(raw);
  if (!description || !Number.isFinite(value) || value <= 0) {
    throw new Error("Informe a descrição e um valor maior que zero");
  }
  await db.ledgerEntry.create({
    data: {
      type: "OPERATING_EXPENSE",
      amountCents: -Math.round(value * 100),
      realized: true,
      description,
    },
  });
  await db.adminAccessLog.create({
    data: {
      email: session.email,
      path: "/admin/financeiro",
      action: `EXPENSE:${description}`,
      success: true,
    },
  });
  revalidatePath("/admin/financeiro");
  redirect("/admin/financeiro?despesa=1");
}
