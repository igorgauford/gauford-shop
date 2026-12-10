import { verifyPasswordHash } from "@/lib/auth";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";

/**
 * Base das rotas de Segurança e Login: exige sessão válida e a
 * SENHA ATUAL correta para qualquer alteração sensível.
 */
export async function requireCustomerWithPassword(currentPassword: string) {
  const session = await getValidCustomerSession();
  if (!session) return { error: "unauthenticated" as const };
  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
  });
  if (!customer) return { error: "unauthenticated" as const };
  if (!verifyPasswordHash(currentPassword, customer.passwordHash)) {
    return { error: "wrong-password" as const };
  }
  return { customer };
}
