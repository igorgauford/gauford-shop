import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "crypto";

/**
 * Proteção do CPF do cliente (LGPD):
 * - o CPF é guardado CRIPTOGRAFADO (AES-256-GCM) em Customer.cpfEnc;
 * - a unicidade e a conferência usam um HMAC-SHA256 do CPF
 *   normalizado (Customer.cpfHmac, único no banco) — nunca o CPF puro.
 * A chave vem de CUSTOMER_DATA_KEY (hex de 32 bytes) no ambiente —
 * nunca no banco, no código ou em logs. O CPF completo nunca é
 * registrado em log nem devolvido por APIs públicas.
 */

function fromHex(hex: string): Uint8Array {
  return new Uint8Array(Buffer.from(hex, "hex"));
}

function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

function key(): Uint8Array {
  const buf = fromHex(process.env.CUSTOMER_DATA_KEY || "");
  if (buf.length !== 32) {
    throw new Error("CUSTOMER_DATA_KEY inválida (esperado hex de 32 bytes)");
  }
  return buf;
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

/** HMAC-SHA256 (hex) do CPF já normalizado — índice de unicidade. */
export function cpfHmac(normalizedCpf: string): string {
  return createHmac("sha256", key()).update(normalizedCpf).digest("hex");
}

export function encryptCpf(normalizedCpf: string): string {
  const iv = new Uint8Array(randomBytes(12));
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = concat(
    new Uint8Array(cipher.update(normalizedCpf, "utf8")),
    new Uint8Array(cipher.final()),
  );
  const tag = new Uint8Array(cipher.getAuthTag());
  return [toHex(iv), toHex(tag), toHex(enc)].join(":");
}

/** Só para uso interno autorizado (ex.: conferência no suporte). */
export function decryptCpf(stored: string): string | null {
  try {
    const [ivHex, tagHex, dataHex] = stored.split(":");
    if (!ivHex || !tagHex || !dataHex) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), fromHex(ivHex));
    decipher.setAuthTag(fromHex(tagHex));
    const out = concat(
      new Uint8Array(decipher.update(fromHex(dataHex))),
      new Uint8Array(decipher.final()),
    );
    return Buffer.from(out).toString("utf8");
  } catch {
    return null;
  }
}
