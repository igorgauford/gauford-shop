import { NextResponse } from "next/server";

import { verifyPasswordHash } from "@/lib/auth";
import { createCustomerToken, setCustomerCookie } from "@/lib/customer-auth";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  const customer = await db.customer.findUnique({ where: { email } });
  if (!customer || !verifyPasswordHash(password, customer.passwordHash)) {
    return NextResponse.json(
      { message: "E-mail ou senha inválidos" },
      { status: 401 },
    );
  }

  setCustomerCookie(
    createCustomerToken(customer.id, customer.email, customer.sessionVersion),
  );
  return NextResponse.json({ ok: true });
}
