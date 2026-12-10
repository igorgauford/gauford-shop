import { randomInt } from "crypto";
import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { parseBirthDate } from "@/lib/customers/birthdate";
import { normalizeCpf } from "@/lib/customers/cpf";
import { cpfHmac } from "@/lib/customers/crypto";
import { toE164Br } from "@/lib/customers/phone";
import {
  clientIp,
  registerAttempt,
  tooManyAttempts,
} from "@/lib/customers/recovery";
import { db } from "@/lib/db";
import { isSmsConfigured, sendSms } from "@/lib/sms/twilio";

const GENERIC_ERROR =
  "Os dados informados não conferem. Verifique o CPF e a data de nascimento e tente de novo.";

/**
 * Envia o código de recuperação por SMS para o celular CADASTRADO
 * do cliente (nunca para um número informado na hora). Código de 6
 * dígitos, guardado como hash, válido por 10 minutos, uso único.
 * Limites: o teto geral de tentativas + no máximo 3 envios por hora.
 */
export async function POST(request: Request) {
  if (!isSmsConfigured()) {
    return NextResponse.json(
      { message: "A recuperação por SMS não está disponível no momento. Use a pergunta secreta." },
      { status: 503 },
    );
  }

  let body: { cpf?: string; birthDate?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const cpf = normalizeCpf(String(body.cpf || ""));
  const birth = parseBirthDate(String(body.birthDate || ""));
  if (cpf.length !== 11 || !birth) {
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  const hmac = cpfHmac(cpf);
  const cpfKey = `cpf:${hmac}`;
  const ipKey = `ip:${clientIp(request)}`;
  const smsKey = `sms:${hmac}`;
  if ((await tooManyAttempts(cpfKey)) || (await tooManyAttempts(ipKey))) {
    return NextResponse.json(
      { message: "Muitas tentativas. Aguarde 15 minutos e tente de novo, ou fale com o suporte." },
      { status: 429 },
    );
  }
  const sendsLastHour = await db.recoveryAttempt.count({
    where: { key: smsKey, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (sendsLastHour >= 3) {
    return NextResponse.json(
      { message: "Limite de códigos por SMS atingido. Aguarde uma hora ou use a pergunta secreta." },
      { status: 429 },
    );
  }

  const customer = await db.customer.findUnique({
    where: { cpfHmac: hmac },
    select: { id: true, birthDate: true, phone: true },
  });
  const birthMatches =
    customer?.birthDate != null &&
    customer.birthDate.getUTCFullYear() === birth.getUTCFullYear() &&
    customer.birthDate.getUTCMonth() === birth.getUTCMonth() &&
    customer.birthDate.getUTCDate() === birth.getUTCDate();

  if (!customer || !birthMatches || !customer.phone) {
    await registerAttempt(cpfKey);
    await registerAttempt(ipKey);
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  const code = String(randomInt(100000, 1000000));
  await db.smsRecoveryCode.create({
    data: {
      customerId: customer.id,
      codeHash: hashPassword(code),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  const sent = await sendSms(
    toE164Br(customer.phone),
    `Gauford Shop: seu codigo de recuperacao e ${code}. Vale por 10 minutos. Nao compartilhe.`,
  );
  if (!sent) {
    return NextResponse.json(
      { message: "Não foi possível enviar o SMS agora. Tente a pergunta secreta ou tente de novo em instantes." },
      { status: 502 },
    );
  }

  await registerAttempt(smsKey);
  return NextResponse.json({ ok: true });
}
