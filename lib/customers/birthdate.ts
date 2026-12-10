/**
 * Data de nascimento: validação estrita (data real de calendário,
 * nunca futura) e cálculo de idade. Funções puras.
 */

export interface BirthDateCheck {
  ok: boolean;
  /** Data normalizada (meia-noite UTC) quando válida. */
  date?: Date;
  age?: number;
  error?: string;
}

/** Aceita "YYYY-MM-DD" (input type=date) e devolve a data ou null. */
export function parseBirthDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  // Rejeita datas impossíveis que o Date "corrigiria" (ex.: 30/02).
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Idade em anos completos na data de referência. */
export function ageOn(birth: Date, ref: Date): number {
  let age = ref.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = ref.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && ref.getUTCDate() < birth.getUTCDate())
  ) {
    age--;
  }
  return age;
}

/**
 * Regras do cadastro: data real, não futura, idade entre 18 e 120
 * anos (conta é de pessoa maior de idade, titular do próprio CPF).
 */
export function validateBirthDate(
  value: string,
  now: Date = new Date(),
): BirthDateCheck {
  const date = parseBirthDate(value);
  if (!date) {
    return { ok: false, error: "Informe uma data de nascimento válida." };
  }
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (date.getTime() > today.getTime()) {
    return { ok: false, error: "A data de nascimento não pode ser futura." };
  }
  const age = ageOn(date, today);
  if (age > 120) {
    return { ok: false, error: "Confira a data de nascimento informada." };
  }
  if (age < 18) {
    return {
      ok: false,
      error:
        "O cadastro na Gauford Shop é para maiores de 18 anos, titulares do próprio CPF.",
    };
  }
  return { ok: true, date, age };
}
