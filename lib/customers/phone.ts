/**
 * Telefone brasileiro: normalização e validação simples.
 * Aceita com ou sem +55, com ou sem máscara. Celular (11 dígitos,
 * começa com 9) ou fixo (10 dígitos), DDD entre 11 e 99.
 */

export function normalizePhone(raw: string): string {
  let digits = String(raw || "").replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidBrPhone(raw: string): boolean {
  const digits = normalizePhone(raw);
  if (digits.length !== 10 && digits.length !== 11) return false;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  if (digits.length === 11 && digits[2] !== "9") return false;
  return true;
}

/** Formato internacional para envio de SMS: +55DDDNUMERO. */
export function toE164Br(raw: string): string {
  return `+55${normalizePhone(raw)}`;
}

/** (81) 99999-9999 / (81) 3333-3333 — só para exibição. */
export function formatPhoneBr(raw: string): string {
  const d = normalizePhone(raw);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return raw;
}

/** Máscara parcial enquanto digita. */
export function formatPhonePartial(raw: string): string {
  const d = normalizePhone(raw).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** (81) 9••••-••99 — mostra DDD e os 2 últimos dígitos. */
export function maskPhoneBr(raw: string): string {
  const d = normalizePhone(raw);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d[2]}••••-••${d.slice(9)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ••••-••${d.slice(8)}`;
  return "seu celular cadastrado";
}
