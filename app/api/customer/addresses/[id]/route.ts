import { NextResponse } from "next/server";

import { getValidCustomerSession } from "@/lib/customer-auth";
import { parseAddressInput } from "@/lib/customers/addresses";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function ownAddress(idParam: string) {
  const session = await getValidCustomerSession();
  if (!session) return { error: 401 as const };
  const id = Number(idParam);
  const address = await db.customerAddress.findFirst({
    where: { id, customerId: session.customerId },
  });
  if (!address) return { error: 404 as const };
  return { session, address };
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const own = await ownAddress(params.id);
  if ("error" in own) {
    return NextResponse.json(
      { message: own.error === 401 ? "Faça login para continuar." : "Endereço não encontrado." },
      { status: own.error },
    );
  }
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ message: "Invalid body" }, { status: 400 });
  }

  if (body.isDefault === true) {
    await db.customerAddress.updateMany({
      where: { customerId: own.session.customerId },
      data: { isDefault: false },
    });
    await db.customerAddress.update({
      where: { id: own.address.id },
      data: { isDefault: true },
    });
    return NextResponse.json({ ok: true });
  }

  const input = parseAddressInput(body);
  if (!input) {
    return NextResponse.json(
      { message: "Confira os dados do endereço (CEP com 8 dígitos, cidade e UF são obrigatórios)." },
      { status: 400 },
    );
  }
  const updated = await db.customerAddress.update({
    where: { id: own.address.id },
    data: input,
  });
  return NextResponse.json({ ok: true, address: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const own = await ownAddress(params.id);
  if ("error" in own) {
    return NextResponse.json(
      { message: own.error === 401 ? "Faça login para continuar." : "Endereço não encontrado." },
      { status: own.error },
    );
  }
  await db.customerAddress.delete({ where: { id: own.address.id } });
  if (own.address.isDefault) {
    const next = await db.customerAddress.findFirst({
      where: { customerId: own.session.customerId },
      orderBy: { createdAt: "asc" },
    });
    if (next) {
      await db.customerAddress.update({
        where: { id: next.id },
        data: { isDefault: true },
      });
    }
  }
  return NextResponse.json({ ok: true });
}
