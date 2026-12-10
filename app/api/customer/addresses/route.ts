import { NextResponse } from "next/server";

import { getValidCustomerSession } from "@/lib/customer-auth";
import { parseAddressInput } from "@/lib/customers/addresses";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getValidCustomerSession();
  if (!session) {
    return NextResponse.json({ message: "Faça login para continuar." }, { status: 401 });
  }
  const addresses = await db.customerAddress.findMany({
    where: { customerId: session.customerId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(request: Request) {
  const session = await getValidCustomerSession();
  if (!session) {
    return NextResponse.json({ message: "Faça login para continuar." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const input = body ? parseAddressInput(body) : null;
  if (!input) {
    return NextResponse.json(
      { message: "Confira os dados do endereço (CEP com 8 dígitos, cidade e UF são obrigatórios)." },
      { status: 400 },
    );
  }
  const count = await db.customerAddress.count({
    where: { customerId: session.customerId },
  });
  const created = await db.customerAddress.create({
    data: {
      ...input,
      customerId: session.customerId,
      isDefault: count === 0 || body?.isDefault === true,
    },
  });
  if (created.isDefault) {
    await db.customerAddress.updateMany({
      where: { customerId: session.customerId, id: { not: created.id } },
      data: { isDefault: false },
    });
  }
  return NextResponse.json({ ok: true, address: created });
}
