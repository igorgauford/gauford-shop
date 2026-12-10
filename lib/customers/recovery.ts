import { db } from "@/lib/db";

/**
 * Limite de tentativas da recuperação de senha: no máximo 5
 * tentativas por chave (CPF ou IP) em 15 minutos. As tentativas
 * ficam registradas em RecoveryAttempt — sem CPF em texto puro,
 * só o HMAC.
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function tooManyAttempts(key: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);
  const count = await db.recoveryAttempt.count({
    where: { key, createdAt: { gte: since } },
  });
  return count >= MAX_ATTEMPTS;
}

export async function registerAttempt(key: string): Promise<void> {
  await db.recoveryAttempt.create({ data: { key } }).catch(() => {});
}

export async function clearAttempts(key: string): Promise<void> {
  await db.recoveryAttempt.deleteMany({ where: { key } }).catch(() => {});
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "desconhecido";
}
