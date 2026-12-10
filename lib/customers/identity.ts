import { validateBirthDate } from "@/lib/customers/birthdate";
import { isValidCpf, normalizeCpf } from "@/lib/customers/cpf";
import { cpfHmac, encryptCpf } from "@/lib/customers/crypto";
import { db } from "@/lib/db";

/**
 * Núcleo central de identidade do cliente (cadastro e completar
 * cadastro usam exatamente as mesmas regras):
 * - CPF com dígitos verificadores válidos;
 * - CPF único: o HMAC não pode pertencer a outro cliente;
 * - data de nascimento real, não futura, titular maior de idade.
 * Nada aqui registra CPF em log.
 */

export interface IdentityInput {
  cpf: string;
  birthDate: string;
}

export type IdentityResult =
  | {
      ok: true;
      data: { cpfEnc: string; cpfHmac: string; birthDate: Date };
    }
  | { ok: false; status: number; message: string };

export async function prepareIdentity(
  input: IdentityInput,
  excludeCustomerId?: number,
): Promise<IdentityResult> {
  const cpf = normalizeCpf(input.cpf);
  if (!isValidCpf(cpf)) {
    return {
      ok: false,
      status: 400,
      message: "CPF inválido. Confira os números e tente de novo.",
    };
  }

  const birth = validateBirthDate(input.birthDate);
  if (!birth.ok || !birth.date) {
    return {
      ok: false,
      status: 400,
      message: birth.error || "Data de nascimento inválida.",
    };
  }

  const hmac = cpfHmac(cpf);
  const clash = await db.customer.findUnique({
    where: { cpfHmac: hmac },
    select: { id: true },
  });
  if (clash && clash.id !== excludeCustomerId) {
    // Não revela nada da outra conta (LGPD): só orienta o caminho.
    return {
      ok: false,
      status: 409,
      message:
        "Este CPF já está vinculado a uma conta Gauford. Se a conta é sua, entre e recupere o acesso; se você não reconhece esse vínculo, fale com o suporte.",
    };
  }

  return {
    ok: true,
    data: { cpfEnc: encryptCpf(cpf), cpfHmac: hmac, birthDate: birth.date },
  };
}
