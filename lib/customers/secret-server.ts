import { hashPassword, verifyPasswordHash } from "@/lib/auth";
import { normalizeAnswer } from "@/lib/customers/secret";

/**
 * Hash da resposta da pergunta secreta (somente servidor): scrypt
 * sobre a resposta normalizada — "São Paulo", "sao paulo" e
 * "SÃO  PAULO" conferem igual.
 */
export function hashSecretAnswer(answer: string): string {
  return hashPassword(normalizeAnswer(answer));
}

export function verifySecretAnswer(answer: string, storedHash: string): boolean {
  return verifyPasswordHash(normalizeAnswer(answer), storedHash);
}
