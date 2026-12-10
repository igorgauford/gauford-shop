import { NextResponse } from "next/server";

import { getValidCustomerSession } from "@/lib/customer-auth";
import { prepareIdentity } from "@/lib/customers/identity";
import { isValidBrPhone, normalizePhone } from "@/lib/customers/phone";
import {
  isKnownQuestion,
  normalizeAnswer,
} from "@/lib/customers/secret";
import { hashSecretAnswer } from "@/lib/customers/secret-server";
import { db } from "@/lib/db";

/**
 * Clientes cadastrados antes da Etapa 1 (sem CPF/nascimento)
 * completam o cadastro logados, com as mesmas validações e a mesma
 * regra de unicidade do CPF.
 */
export async function POST(request: Request) {
  const session = await getValidCustomerSession();
  if (!session) {
    return NextResponse.json(
      { message: "Faça login para continuar." },
      { status: 401 },
    );
  }

  let body: { cpf?: string; birthDate?: string; secretQuestion?: string; secretAnswer?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
    select: { id: true, cpfHmac: true, secretAnswerHash: true },
  });
  if (!customer) {
    return NextResponse.json(
      { message: "Conta não encontrada." },
      { status: 404 },
    );
  }
  if (customer.cpfHmac && customer.secretAnswerHash) {
    return NextResponse.json(
      { message: "Seu cadastro já está completo." },
      { status: 409 },
    );
  }

  const data: {
    cpfEnc?: string;
    cpfHmac?: string;
    birthDate?: Date;
    secretQuestion?: string;
    secretAnswerHash?: string;
    phone?: string;
  } = {};

  if (!customer.cpfHmac) {
    const identity = await prepareIdentity(
      { cpf: String(body.cpf || ""), birthDate: String(body.birthDate || "") },
      customer.id,
    );
    if (!identity.ok) {
      return NextResponse.json(
        { message: identity.message },
        { status: identity.status },
      );
    }
    Object.assign(data, identity.data);
  }

  const phoneRaw = String(body.phone || "");
  if (phoneRaw) {
    if (!isValidBrPhone(phoneRaw)) {
      return NextResponse.json(
        { message: "Informe um celular válido com DDD." },
        { status: 400 },
      );
    }
    data.phone = normalizePhone(phoneRaw);
  }

  if (!customer.secretAnswerHash) {
    const secretQuestion = String(body.secretQuestion || "");
    const secretAnswer = String(body.secretAnswer || "");
    if (!isKnownQuestion(secretQuestion) || normalizeAnswer(secretAnswer).length < 3) {
      return NextResponse.json(
        {
          message:
            "Escolha uma pergunta secreta e informe a resposta (ela serve para recuperar sua senha).",
        },
        { status: 400 },
      );
    }
    data.secretQuestion = secretQuestion;
    data.secretAnswerHash = hashSecretAnswer(secretAnswer);
  }

  await db.customer.update({ where: { id: customer.id }, data });
  return NextResponse.json({ ok: true });
}
