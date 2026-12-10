import { NextResponse } from "next/server";

import { hashPassword, verifyPasswordHash } from "@/lib/auth";
import { parseBirthDate } from "@/lib/customers/birthdate";
import { normalizeCpf } from "@/lib/customers/cpf";
import { cpfHmac } from "@/lib/customers/crypto";
import {
  clearAttempts,
  clientIp,
  registerAttempt,
  tooManyAttempts,
} from "@/lib/customers/recovery";
import { db } from "@/lib/db";

const GENERIC_ERROR =
  "Código inválido ou expirado. Peça um novo código e tente de novo.";

/**
 * Confere o código SMS + CPF + nascimento e troca a senha,
 * invalidando as sessões anteriores (sessionVersion + 1).
 */
export async function POST(request: Request) {
  let body: {
    cpf?: string;
    birthDate?: string;
    code?: string;
    newPassword?: string;
    confirmPassword?: string;
  };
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

  const cpf = normalizeCpf(String(body.cpf || ""));
  const birth = parseBirthDate(String(body.birthDate || ""));
  const code = String(body.code || "").replace(/\D/g, "");
  if (cpf.length !== 11 || !birth || code.length !== 6) {
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  const hmac = cpfHmac(cpf);
  const cpfKey = `cpf:${hmac}`;
  const ipKey = `ip:${clientIp(request)}`;
  if ((await tooManyAttempts(cpfKey)) || (await tooManyAttempts(ipKey))) {
    return NextResponse.json(
      { message: "Muitas tentativas. Aguarde 15 minutos e tente de novo, ou fale com o suporte." },
      { status: 429 },
    );
  }

  const customer = await db.customer.findUnique({ where: { cpfHmac: hmac } });
  const birthMatches =
    customer?.birthDate != null &&
    customer.birthDate.getUTCFullYear() === birth.getUTCFullYear() &&
    customer.birthDate.getUTCMonth() === birth.getUTCMonth() &&
    customer.birthDate.getUTCDate() === birth.getUTCDate();

  const latest = customer
    ? await db.smsRecoveryCode.findFirst({
        where: { customerId: customer.id, usedAt: null },
        orderBy: { createdAt: "desc" },
      })
    : null;

  const codeMatches =
    latest != null &&
    latest.expiresAt > new Date() &&
    verifyPasswordHash(code, latest.codeHash);

  if (!customer || !birthMatches || !latest || !codeMatches) {
    await registerAttempt(cpfKey);
    await registerAttempt(ipKey);
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  await db.smsRecoveryCode.update({
    where: { id: latest.id },
    data: { usedAt: new Date() },
  });
  await db.customer.update({
    where: { id: customer.id },
    data: {
      passwordHash: hashPassword(newPassword),
      passwordChangedAt: new Date(),
      sessionVersion: { increment: 1 },
    },
  });
  await clearAttempts(cpfKey);
  return NextResponse.json({ ok: true });
}
