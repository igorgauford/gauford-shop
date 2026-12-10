import { NextResponse } from "next/server";

import { parseBirthDate } from "@/lib/customers/birthdate";
import { normalizeCpf } from "@/lib/customers/cpf";
import { cpfHmac } from "@/lib/customers/crypto";
import {
  clientIp,
  registerAttempt,
  tooManyAttempts,
} from "@/lib/customers/recovery";
import { maskPhoneBr } from "@/lib/customers/phone";
import { db } from "@/lib/db";
import { isSmsConfigured } from "@/lib/sms/twilio";

const GENERIC_ERROR =
  "Os dados informados não conferem. Verifique o CPF e a data de nascimento e tente de novo.";

/**
 * Passo 1 da recuperação no site: CPF + data de nascimento.
 * Se conferirem com uma conta que tem pergunta secreta, devolve a
 * pergunta. Qualquer divergência recebe a MESMA mensagem genérica —
 * nunca revela se o CPF existe ou qual dado errou.
 */
export async function POST(request: Request) {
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
    select: { birthDate: true, secretQuestion: true, phone: true },
  });

  const birthMatches =
    customer?.birthDate != null &&
    customer.birthDate.getUTCFullYear() === birth.getUTCFullYear() &&
    customer.birthDate.getUTCMonth() === birth.getUTCMonth() &&
    customer.birthDate.getUTCDate() === birth.getUTCDate();

  if (!customer || !birthMatches || !customer.secretQuestion) {
    await registerAttempt(cpfKey);
    await registerAttempt(ipKey);
    return NextResponse.json({ message: GENERIC_ERROR }, { status: 400 });
  }

  const smsAvailable = isSmsConfigured() && Boolean(customer.phone);
  return NextResponse.json({
    ok: true,
    question: customer.secretQuestion,
    smsAvailable,
    phoneMasked: smsAvailable ? maskPhoneBr(customer.phone || "") : null,
  });
}