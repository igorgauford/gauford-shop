import { NextResponse } from "next/server";

import { requireCustomerWithPassword } from "@/lib/customers/security";
import {
  isKnownQuestion,
  normalizeAnswer,
} from "@/lib/customers/secret";
import { hashSecretAnswer } from "@/lib/customers/secret-server";
import { db } from "@/lib/db";

/** Troca a pergunta/resposta secreta (exige a senha atual). */
export async function POST(request: Request) {
  let body: { currentPassword?: string; secretQuestion?: string; secretAnswer?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const secretQuestion = String(body.secretQuestion || "");
  const secretAnswer = String(body.secretAnswer || "");
  if (!isKnownQuestion(secretQuestion) || normalizeAnswer(secretAnswer).length < 3) {
    return NextResponse.json(
      { message: "Escolha uma pergunta e informe a resposta (mínimo 3 caracteres)." },
      { status: 400 },
    );
  }

  const auth = await requireCustomerWithPassword(String(body.currentPassword || ""));
  if ("error" in auth) {
    return NextResponse.json(
      { message: auth.error === "wrong-password" ? "A senha atual não confere." : "Faça login para continuar." },
      { status: 401 },
    );
  }

  await db.customer.update({
    where: { id: auth.customer.id },
    data: { secretQuestion, secretAnswerHash: hashSecretAnswer(secretAnswer) },
  });
  return NextResponse.json({ ok: true });
}
