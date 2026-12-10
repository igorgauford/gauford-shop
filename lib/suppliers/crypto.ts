import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

/**
 * Criptografia das credenciais de fornecedores (AES-256-GCM).
 * A chave vem de SUPPLIER_SECRET_KEY (hex de 32 bytes) nas variáveis de
 * ambiente — nunca fica no banco nem no código.
 */

function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

function fromHex(hex: string): Uint8Array {
  return new Uint8Array(Buffer.from(hex, "hex"));
}

function key(): Uint8Array {
  const buf = fromHex(process.env.SUPPLIER_SECRET_KEY || "");
  if (buf.length !== 32) {
    throw new Error("SUPPLIER_SECRET_KEY inválida (esperado hex de 32 bytes)");
  }
  return buf;
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

export function encryptText(plain: string): string {
  const iv = new Uint8Array(randomBytes(12));
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = concat(
    new Uint8Array(cipher.update(plain, "utf8")),
    new Uint8Array(cipher.final()),
  );
  const tag = new Uint8Array(cipher.getAuthTag());
  return [toHex(iv), toHex(tag), toHex(enc)].join(":");
}

export function decryptText(stored: string): string | null {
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
