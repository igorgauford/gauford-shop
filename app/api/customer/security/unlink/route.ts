import { NextResponse } from "next/server";

import { requireCustomerWithPassword } from "@/lib/customers/security";
import { db } from "@/lib/db";

/**
 * Desvincula Google/Apple da conta (exige a senha atual). A conta
 * continua acessível por e-mail e senha — o cliente nunca fica sem
 * forma de entrar, pois a senha é obrigatória no cadastro.
 */
export async function POST(request: Request) {
  let body: { currentPassword?: string; provider?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }
  const provider = String(body.provider || "");
  if (provider !== "google" && provider !== "apple") {
    return NextResponse.json({ message: "Provedor inválido." }, { status: 400 });
  }

  const auth = await requireCustomerWithPassword(String(body.currentPassword || ""));
  if ("error" in auth) {
    return NextResponse.json(
      { message: auth.error === "wrong-password" ? "A senha atual não confere." : "Faça login para continuar." },
      { status: 401 },
    );
  }

  await db.socialIdentity.deleteMany({
    where: { customerId: auth.customer.id, provider },
  });
  return NextResponse.json({ ok: true });
}
