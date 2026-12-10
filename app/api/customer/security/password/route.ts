import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { createCustomerToken, setCustomerCookie } from "@/lib/customer-auth";
import { requireCustomerWithPassword } from "@/lib/customers/security";
import { db } from "@/lib/db";

/**
 * Troca de senha logado (Segurança e Login): confere a senha atual,
 * troca, invalida as OUTRAS sessões (sessionVersion + 1) e reemite
 * o cookie desta sessão para o cliente continuar logado.
 */
export async function POST(request: Request) {
  let body: { currentPassword?: string; newPassword?: string; confirmPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const newPassword = String(body.newPassword || "");
  const confirmPassword = String(body.confirmPassword || "");
  if (newPassword.length < 8) {
    return NextResponse.json(
      { message: "A nova senha precisa de pelo menos 8 caracteres." },
      { status: 400 },
    );
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { message: "A confirmação de senha não confere." },
      { status: 400 },
    );
  }

  const auth = await requireCustomerWithPassword(String(body.currentPassword || ""));
  if ("error" in auth) {
    return NextResponse.json(
      { message: auth.error === "wrong-password" ? "A senha atual não confere." : "Faça login para continuar." },
      { status: auth.error === "wrong-password" ? 401 : 401 },
    );
  }

  const updated = await db.customer.update({
    where: { id: auth.customer.id },
    data: {
      passwordHash: hashPassword(newPassword),
      passwordChangedAt: new Date(),
      sessionVersion: { increment: 1 },
    },
  });
  setCustomerCookie(
    createCustomerToken(updated.id, updated.email, updated.sessionVersion),
  );
  return NextResponse.json({ ok: true });
}
