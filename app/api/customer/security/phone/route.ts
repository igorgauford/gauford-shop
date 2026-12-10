import { NextResponse } from "next/server";

import { isValidBrPhone, normalizePhone } from "@/lib/customers/phone";
import { requireCustomerWithPassword } from "@/lib/customers/security";
import { db } from "@/lib/db";

/** Troca o celular cadastrado (exige a senha atual). */
export async function POST(request: Request) {
  let body: { currentPassword?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const phone = normalizePhone(String(body.phone || ""));
  if (!isValidBrPhone(phone)) {
    return NextResponse.json(
      { message: "Informe um celular válido com DDD." },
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
    data: { phone },
  });
  return NextResponse.json({ ok: true });
}
