"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hashPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import type { AdminRole } from "@prisma/client";

function requireSeguranca() {
  const session = getAdminSession();
  if (!session || !can(session.role, "SEGURANCA")) {
    throw new Error("Acesso negado");
  }
  return session;
}

export async function createAdminUser(formData: FormData) {
  requireSeguranca();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "OPERADOR") as AdminRole;
  if (!email || password.length < 8) {
    throw new Error("Informe um e-mail e uma senha de pelo menos 8 caracteres");
  }
  await db.adminUser.create({
    data: { email, role, passwordHash: hashPassword(password) },
  });
  await db.adminAccessLog.create({
    data: {
      email: getAdminSession()?.email,
      path: "/admin/seguranca",
      action: `CREATE_USER:${email}:${role}`,
      success: true,
    },
  });
  revalidatePath("/admin/seguranca");
}

export async function toggleAdminUser(formData: FormData) {
  requireSeguranca();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Usuário inválido");
  await db.adminUser.update({ where: { id }, data: { active } });
  revalidatePath("/admin/seguranca");
}
