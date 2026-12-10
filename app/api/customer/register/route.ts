import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { createCustomerToken, setCustomerCookie } from "@/lib/customer-auth";
import { prepareIdentity } from "@/lib/customers/identity";
import { isValidBrPhone, normalizePhone } from "@/lib/customers/phone";
import {
  isKnownQuestion,
  normalizeAnswer,
} from "@/lib/customers/secret";
import { hashSecretAnswer } from "@/lib/customers/secret-server";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  let body: {
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    phone?: string;
    cpf?: string;
    birthDate?: string;
    acceptedTerms?: boolean;
    acceptedPrivacy?: boolean;
    secretQuestion?: string;
    secretAnswer?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const confirmPassword = String(body.confirmPassword || "");

  if (!name || !email.includes("@")) {
    return NextResponse.json(
      { message: "Informe seu nome completo e um e-mail válido." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { message: "A senha precisa de pelo menos 8 caracteres." },
      { status: 400 },
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json(
      { message: "A confirmação de senha não confere." },
      { status: 400 },
    );
  }
  if (body.acceptedTerms !== true || body.acceptedPrivacy !== true) {
    return NextResponse.json(
      {
        message:
          "É preciso aceitar os Termos de Uso e a Política de Privacidade para criar a conta.",
      },
      { status: 400 },
    );
  }

  const existing = await db.customer.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      {
        message:
          "Já existe uma conta Gauford cadastrada com este e-mail. Faça login ou recupere sua senha.",
      },
      { status: 409 },
    );
  }

  const phone = normalizePhone(String(body.phone || ""));
  if (!isValidBrPhone(phone)) {
    return NextResponse.json(
      { message: "Informe um celular válido com DDD (ele é usado para recuperar sua conta por SMS)." },
      { status: 400 },
    );
  }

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

  const identity = await prepareIdentity({
    cpf: String(body.cpf || ""),
    birthDate: String(body.birthDate || ""),
  });
  if (!identity.ok) {
    return NextResponse.json(
      { message: identity.message },
      { status: identity.status },
    );
  }

  const customer = await db.customer.create({
    data: {
      name,
      email,
      phone,
      passwordHash: hashPassword(password),
      passwordChangedAt: new Date(),
      secretQuestion,
      secretAnswerHash: hashSecretAnswer(secretAnswer),
      ...identity.data,
    },
  });
  setCustomerCookie(
    createCustomerToken(customer.id, customer.email, customer.sessionVersion),
  );
  return NextResponse.json({ ok: true });
}
