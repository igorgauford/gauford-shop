import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "crypto";
import { cookies } from "next/headers";
import type { AdminRole } from "@prisma/client";

export const ADMIN_COOKIE = "gauford_admin";
const SESSION_MS = 7 * 24 * 3600 * 1000;

export interface AdminSession {
  email: string;
  role: AdminRole;
}

function secret(): string {
  return process.env.AUTH_SECRET || "";
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(new Uint8Array(a), new Uint8Array(b));
}

export function adminEmail(): string {
  return process.env.ADMIN_EMAIL || "";
}

/** Gera o hash de uma senha no formato "scrypt:<salt>:<hash>". */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

/** Verifica uma senha contra um hash "scrypt:<salt>:<hash>". */
export function verifyPasswordHash(
  password: string,
  stored: string,
): boolean {
  const [scheme, salt, hash] = (stored || "").split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const computed = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return safeEqual(computed, expected);
}

/** Verifica a senha contra ADMIN_PASSWORD_HASH (administrador mestre). */
export function verifyPassword(password: string): boolean {
  return verifyPasswordHash(password, process.env.ADMIN_PASSWORD_HASH || "");
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createSessionToken(
  email: string,
  role: AdminRole = "ADMINISTRADOR",
): string {
  const data = Buffer.from(
    JSON.stringify({ email, role, exp: Date.now() + SESSION_MS }),
  ).toString("base64url");
  return `${data}.${sign(data)}`;
}

const ROLES: AdminRole[] = [
  "ADMINISTRADOR",
  "GERENTE",
  "ATENDIMENTO",
  "OPERADOR",
];

export function readSessionToken(
  token: string | undefined | null,
): AdminSession | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = sign(data);
  if (!safeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof payload.exp !== "number" || Date.now() > payload.exp)
      return null;
    const email = String(payload.email);
    // Tokens antigos (sem função) do administrador mestre continuam válidos.
    const role: AdminRole = ROLES.includes(payload.role)
      ? payload.role
      : email.toLowerCase() === adminEmail().toLowerCase()
        ? "ADMINISTRADOR"
        : "OPERADOR";
    return { email, role };
  } catch {
    return null;
  }
}

export function getAdminSession(): AdminSession | null {
  return readSessionToken(cookies().get(ADMIN_COOKIE)?.value);
}

export function setAdminCookie(token: string) {
  cookies().set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export function clearAdminCookie() {
  cookies().delete(ADMIN_COOKIE);
}
