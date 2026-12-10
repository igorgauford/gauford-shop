import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { createCustomerToken, setCustomerCookie } from "@/lib/customer-auth";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const phone = String(body.phone || "").trim() || null;

  if (!name || !email.includes("@") || password.length < 6) {
    return NextResponse.json(
      { message: "Informe nome, um e-mail válido e uma senha de pelo menos 6 caracteres" },
      { status: 400 },
    );
  }

  const existing = await db.customer.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { message: "Já existe uma conta com este e-mail. Faça login." },
      { status: 409 },
    );
  }

  const customer = await db.customer.create({
    data: { name, email, phone, passwordHash: hashPassword(password) },
  });
  setCustomerCookie(createCustomerToken(customer.id, customer.email));
  return NextResponse.json({ ok: true });
}
