/**
 * Estimativa de prazo de entrega calculada pelo CEP do cliente.
 *
 * prazo = dias de postagem do fornecedor (Supplier.dispatchDays)
 *       + transporte estimado da macrorregião de origem (Supplier.originUf)
 *         até a macrorregião do CEP de destino.
 *
 * É uma ESTIMATIVA por faixa (não é cotação ao vivo de transportadora):
 * as faixas têm folga para não prometer prazo que não se cumpre.
 * Funções puras — podem rodar no cliente e no servidor.
 */

export type Macro = "SE" | "SUL" | "NE" | "N" | "CO" | "EX";

const UF_MACRO: Record<string, Macro> = {
  SP: "SE", RJ: "SE", ES: "SE", MG: "SE",
  PR: "SUL", SC: "SUL", RS: "SUL",
  BA: "NE", SE: "NE", PE: "NE", AL: "NE", PB: "NE", RN: "NE",
  CE: "NE", PI: "NE", MA: "NE",
  AC: "N", AM: "N", AP: "N", PA: "N", RO: "N", RR: "N", TO: "N",
  DF: "CO", GO: "CO", MT: "CO", MS: "CO",
  EX: "EX",
};

export function macroOfUf(uf: string | null | undefined): Macro {
  if (!uf) return "SE";
  return UF_MACRO[uf.toUpperCase()] ?? "SE";
}

/** Macrorregião de destino a partir do CEP (somente dígitos). */
export function macroOfCep(cepDigits: string): Macro | null {
  const cep = (cepDigits || "").replace(/\D/g, "");
  if (cep.length !== 8) return null;
  const d1 = cep[0];
  const d2 = Number(cep.slice(0, 2));
  if (d1 === "0" || d1 === "1" || d1 === "2" || d1 === "3") return "SE";
  if (d1 === "4" || d1 === "5") return "NE";
  if (d1 === "6") return d2 >= 66 ? "N" : "NE"; // 66-69: AC/RO/AP/AM/RR/PA
  if (d1 === "7") return "CO";
  if (d1 === "8" || d1 === "9") return "SUL";
  return null;
}

/** Transporte estimado em dias úteis: [mín, máx] por par origem → destino. */
const TRANSIT: Record<Macro, Record<Macro, [number, number]>> = {
  SE: { SE: [1, 4], SUL: [3, 6], NE: [5, 10], N: [8, 14], CO: [4, 8], EX: [10, 18] },
  SUL: { SE: [3, 6], SUL: [1, 4], NE: [7, 12], N: [10, 16], CO: [5, 9], EX: [10, 18] },
  NE: { SE: [5, 10], SUL: [7, 12], NE: [1, 5], N: [6, 11], CO: [6, 11], EX: [10, 18] },
  N: { SE: [8, 14], SUL: [10, 16], NE: [6, 11], N: [2, 7], CO: [6, 10], EX: [10, 18] },
  CO: { SE: [4, 8], SUL: [5, 9], NE: [6, 11], N: [6, 10], CO: [1, 5], EX: [10, 18] },
  EX: { SE: [10, 18], SUL: [10, 18], NE: [10, 18], N: [12, 20], CO: [10, 18], EX: [10, 18] },
};

export interface DeliveryEstimate {
  minDays: number;
  maxDays: number;
  minDate: Date;
  maxDate: Date;
}

/** Soma `n` dias úteis (seg–sex) a partir de `from`. */
/** Feriados nacionais fixos (MM-DD). Móveis (Carnaval, Sexta Santa, Corpus
 *  Christi) ficam fora por ora — as faixas já têm folga. */
const FIXED_HOLIDAYS = new Set([
  "01-01", "04-21", "05-01", "09-07", "10-12",
  "11-02", "11-15", "11-20", "12-25",
]);

function isFixedHoliday(d: Date): boolean {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return FIXED_HOLIDAYS.has(`${mm}-${dd}`);
}

/** Soma `n` dias úteis (seg–sex, sem feriados nacionais fixos) a partir de `from`. */
export function addBusinessDays(from: Date, n: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6 && !isFixedHoliday(d)) added++;
  }
  return d;
}

export function estimateDelivery(
  dispatchDays: number,
  originUf: string | null | undefined,
  cepDigits: string,
  from: Date = new Date(),
): DeliveryEstimate | null {
  const dest = macroOfCep(cepDigits);
  if (!dest) return null;
  const origin = macroOfUf(originUf);
  const [tMin, tMax] = TRANSIT[origin][dest];
  const dispatch = Math.max(0, Math.min(30, dispatchDays || 0));
  const minDays = dispatch + tMin;
  const maxDays = dispatch + tMax;
  return {
    minDays,
    maxDays,
    minDate: addBusinessDays(from, minDays),
    maxDate: addBusinessDays(from, maxDays),
  };
}

export function formatDateBR(d: Date): string {
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatEstimate(e: DeliveryEstimate): string {
  return `entre ${e.minDays} e ${e.maxDays} dias úteis (${formatDateBR(e.minDate)} a ${formatDateBR(e.maxDate)})`;
}
