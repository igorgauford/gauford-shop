import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { parseBirthDate } from "@/lib/customers/birthdate";
import { normalizeCpf } from "@/lib/customers/cpf";
import { cpfHmac } from "@/lib/customers/crypto";
import {
  clearAttempts,
  clientIp,
  registerAttempt,
  tooManyAttempts,
} from "@/lib/customers/recovery";
import { verifySecretAnswer } from "@/lib/customers/secret-server";
import { db } from "@/lib/db";

const GENERIC_ERROR =
  "Os dados informados não conferem. Recomece a recuperação e tente de novo.";

/**
 * Passo final da recuperação: confere CPF + nascimento + resposta da
 * pergunta secreta de uma vez (sem confiar em estado do navegador) e,
 * se tudo conferir, troca a senha e invalida todas as sessões
 * anteriores (sessionVersion + 1).
 */
export async function POST(request: Request) {
  let body: {
    cpf?: string;
    birthDate?: string;
    answer?: string;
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
  if (cpf.length !== 11 || !birth) {
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  const hmac = cpfHmac(cpf);
  const cpfKey = `cpf:${hmac}`;
  const ipKey = `ip:${clientIp(request)}`;
  if ((await tooManyAttempts(cpfKey)) || (await tooManyAttempts(ipKey))) {
    return NextResponse.json(
      {
        message:
          "Muitas tentativas. Aguarde 15 minutos e tente de novo, ou fale com o suporte.",
      },
      { status: 429 },
    );
  }

  const customer = await db.customer.findUnique({
    where: { cpfHmac: hmac },
  });

  const birthMatches =
    customer?.birthDate != null &&
    customer.birthDate.getUTCFullYear() === birth.getUTCFullYear() &&
    customer.birthDate.getUTCMonth() === birth.getUTCMonth() &&
    customer.birthDate.getUTCDate() === birth.getUTCDate();

  const answerMatches =
    customer?.secretAnswerHash != null &&
    verifySecretAnswer(String(body.answer || ""), customer.secretAnswerHash);

  if (!customer || !birthMatches || !answerMatches) {
    await registerAttempt(cpfKey);
    await registerAttempt(ipKey);
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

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
