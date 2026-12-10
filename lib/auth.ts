import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "gauford_admin";
const SESSION_MS = 7 * 24 * 3600 * 1000;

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

/** Verifica a senha contra ADMIN_PASSWORD_HASH (formato "scrypt:<salt>:<hash>"). */
export function verifyPassword(password: string): boolean {
  const stored = process.env.ADMIN_PASSWORD_HASH || "";
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const computed = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return safeEqual(computed, expected);
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createSessionToken(email: string): string {
  const data = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_MS }),
  ).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function readSessionToken(
  token: string | undefined | null,
): { email: string } | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = sign(data);
  if (!safeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof payload.exp !== "number" || Date.now() > payload.exp)
      return null;
    return { email: String(payload.email) };
  } catch {
    return null;
  }
}

export function getAdminSession(): { email: string } | null {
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
