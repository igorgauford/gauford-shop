import { NextResponse } from "next/server";

import { getCustomerSession } from "@/lib/customer-auth";
import { prepareIdentity } from "@/lib/customers/identity";
import { db } from "@/lib/db";

/**
 * Clientes cadastrados antes da Etapa 1 (sem CPF/nascimento)
 * completam o cadastro logados, com as mesmas validações e a mesma
 * regra de unicidade do CPF.
 */
export async function POST(request: Request) {
  const session = getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { message: "Faça login para continuar." },
      { status: 401 },
    );
  }

  let body: { cpf?: string; birthDate?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
    select: { id: true, cpfHmac: true },
  });
  if (!customer) {
    return NextResponse.json(
      { message: "Conta não encontrada." },
      { status: 404 },
    );
  }
  if (customer.cpfHmac) {
    return NextResponse.json(
      { message: "Seu cadastro já está completo." },
      { status: 409 },
    );
  }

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

  await db.customer.update({
    where: { id: customer.id },
    data: identity.data,
  });
  return NextResponse.json({ ok: true });
}
