import { NextResponse } from "next/server";

import {
  adminEmail,
  createSessionToken,
  setAdminCookie,
  verifyPassword,
  verifyPasswordHash,
} from "@/lib/auth";
import { db } from "@/lib/db";

async function logAccess(email: string, success: boolean) {
  try {
    await db.adminAccessLog.create({
      data: { email, path: "/admin/login", action: "LOGIN", success },
    });
  } catch {
    // Log nunca pode quebrar o login.
  }
}

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  // 1) Administrador mestre (variáveis de ambiente) — acesso total.
  if (email === adminEmail().toLowerCase() && verifyPassword(password)) {
    await logAccess(email, true);
    setAdminCookie(createSessionToken(email, "ADMINISTRADOR"));
    return NextResponse.json({ ok: true });
  }

  // 2) Usuários do painel cadastrados em Segurança e permissões.
  const user = await db.adminUser
    .findUnique({ where: { email } })
    .catch(() => null);
  if (
    user &&
    user.active &&
    verifyPasswordHash(password, user.passwordHash)
  ) {
    await logAccess(email, true);
    setAdminCookie(createSessionToken(email, user.role));
    return NextResponse.json({ ok: true });
  }

  await logAccess(email, false);
  return NextResponse.json(
    { message: "E-mail ou senha inválidos" },
    { status: 401 },
  );
}
