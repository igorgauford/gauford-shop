import { NextResponse } from "next/server";

import { clearCustomerCookie, getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";

/**
 * Encerra TODAS as sessões (inclusive esta): sobe a sessionVersion
 * e limpa o cookie. O cliente entra de novo com a senha.
 */
export async function POST() {
  const session = await getValidCustomerSession();
  if (!session) {
    return NextResponse.json({ message: "Faça login para continuar." }, { status: 401 });
  }
  await db.customer.update({
    where: { id: session.customerId },
    data: { sessionVersion: { increment: 1 } },
  });
  clearCustomerCookie();
  return NextResponse.json({ ok: true });
}
