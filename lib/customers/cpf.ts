/**
 * Validação real de CPF brasileiro (dígitos verificadores).
 * Funções puras — usadas no servidor (fonte da verdade) e no
 * formulário de cadastro (retorno imediato ao cliente).
 */

/** Remove tudo que não é dígito. */
export function normalizeCpf(value: string): string {
  return String(value || "").replace(/\D/g, "");
}

/**
 * CPF válido: 11 dígitos, nem todos iguais, e os dois dígitos
 * verificadores conferem pelo algoritmo oficial.
 */
export function isValidCpf(value: string): boolean {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const digit = (base: string, factor: number): number => {
    let sum = 0;
    for (let i = 0; i < base.length; i++) {
      sum += Number(base[i]) * (factor - i);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  if (digit(cpf.slice(0, 9), 10) !== Number(cpf[9])) return false;
  if (digit(cpf.slice(0, 10), 11) !== Number(cpf[10])) return false;
  return true;
}

/** 52998224725 → "529.982.247-25" (só formata se tiver 11 dígitos). */
export function formatCpf(value: string): string {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11) return value;
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}

/** Máscara para exibição sem necessidade: "•••.982.247-••". */
export function maskCpf(value: string): string {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11) return "•••.•••.•••-••";
  return `•••.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-••`;
}

/** Formata enquanto digita: "529982" → "529.982". */
export function formatCpfPartial(value: string): string {
  const cpf = normalizeCpf(value).slice(0, 11);
  return cpf
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
