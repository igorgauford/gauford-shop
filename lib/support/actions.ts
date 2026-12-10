"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupportTicketStatus } from "@prisma/client";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

/** Cliente envia uma mensagem de suporte (página pública /suporte). */
export async function createSupportTicket(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const subject = String(formData.get("subject") || "").trim() || null;
  const message = String(formData.get("message") || "").trim();
  if (!name || !email.includes("@") || message.length < 5) {
    throw new Error("Preencha nome, um e-mail válido e a mensagem");
  }
  await db.supportTicket.create({ data: { name, email, subject, message } });
  redirect("/suporte?enviado=1");
}

export async function setTicketStatus(formData: FormData) {
  const session = getAdminSession();
  if (!session || !can(session.role, "ATENDIMENTO")) {
    throw new Error("Acesso negado");
  }
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") || "") as SupportTicketStatus;
  if (!id || !status) throw new Error("Chamado inválido");
  await db.supportTicket.update({ where: { id }, data: { status } });
  revalidatePath("/admin/atendimento");
}
