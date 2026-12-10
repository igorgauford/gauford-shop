import { createHmac, timingSafeEqual } from "crypto";

import { db } from "@/lib/db";
import { cookies } from "next/headers";

export const CUSTOMER_COOKIE = "gauford_customer";
const SESSION_MS = 30 * 24 * 3600 * 1000;

export interface CustomerSession {
  customerId: number;
  email: string;
  sessionVersion: number;
}

function secret(): string {
  return process.env.AUTH_SECRET || "";
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return (
    a.length === b.length &&
    timingSafeEqual(new Uint8Array(a), new Uint8Array(b))
  );
}

export function createCustomerToken(
  customerId: number,
  email: string,
  sessionVersion: number = 0,
): string {
  const data = Buffer.from(
    JSON.stringify({
      customerId,
      email,
      sv: sessionVersion,
      exp: Date.now() + SESSION_MS,
    }),
  ).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function readCustomerToken(
  token: string | undefined | null,
): CustomerSession | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  if (!safeEqual(Buffer.from(sig), Buffer.from(sign(data)))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof payload.exp !== "number" || Date.now() > payload.exp)
      return null;
    return {
      customerId: Number(payload.customerId),
      email: String(payload.email),
      // Tokens antigos (sem sv) valem como versão 0.
      sessionVersion: Number(payload.sv ?? 0),
    };
  } catch {
    return null;
  }
}

export function getCustomerSession(): CustomerSession | null {
  return readCustomerToken(cookies().get(CUSTOMER_COOKIE)?.value);
}

export function setCustomerCookie(token: string) {
  cookies().set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export function clearCustomerCookie() {
  cookies().set(CUSTOMER_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Rótulos em português das situações do pedido (área do cliente). */
export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Aguardando pagamento",
  PAID: "Pagamento confirmado",
  SUPPLIER_PENDING: "Em processamento",
  SUPPLIER_ORDERED: "Pedido feito ao fornecedor",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
  NEEDS_REVIEW: "Em análise",
};

/**
 * Sessão conferida no banco: se a senha foi trocada depois que o
 * token foi emitido (sessionVersion diferente), a sessão antiga não
 * vale mais. Usar nas áreas sensíveis da conta (conta, pedidos,
 * favoritos, checkout).
 */
export async function getValidCustomerSession(): Promise<CustomerSession | null> {
  const session = getCustomerSession();
  if (!session) return null;
  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
    select: { sessionVersion: true },
  });
  if (!customer || customer.sessionVersion !== session.sessionVersion) {
    return null;
  }
  return session;
}
