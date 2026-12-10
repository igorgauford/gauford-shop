/**
 * Pontuação de oportunidades (Automação Inteligente, Etapa C).
 *
 * Avalia um produto com os dados REAIS disponíveis — margem verdadeira
 * do motor de preços (já com taxa do gateway e impostos configurados),
 * vendas internas, favoritos, avaliações, estoque, prazo, histórico de
 * preços, qualidade das informações e confiabilidade do fornecedor.
 * Quando uma fonte autorizada informar popularidade externa (Etapa F),
 * ela entra no fator "procura" identificada como indicador externo;
 * sem ela, usam-se os sinais internos da loja.
 *
 * Função pura: recebe um objeto simples e devolve score 0–100,
 * classificação, fatores e motivos. Regras duras do plano:
 *  - Sem custo > 0 ou sem preço calculável → NÃO elegível (nunca
 *    publicar): classificação "Não recomendado".
 *  - Sem título ou sem imagem → NÃO elegível.
 *  - Margem abaixo da mínima → no máximo "Oportunidade moderada".
 *  - Margem não positiva → NÃO elegível.
 */

export interface ScoreSupplier {
  active: boolean;
  integrationMode: string;
  hasError: boolean;
  productCount: number;
  /** Confiabilidade real 0–100 (Etapa E); null = sem dados ainda. */
  reliability?: number | null;
}

export interface ScoreInput {
  title: string;
  imageUrl: string | null;
  galleryCount: number;
  description: string | null;
  brand: string | null;
  hasSpecs: boolean;
  hasCategory: boolean;
  costCents: number;
  shippingCents: number;
  /** Margem real (%) no preço de venda atual, pelo motor de preços. */
  marginAtSalePercent: number | null;
  /** Margem real (%) no preço sugerido pelo motor, se houver. */
  marginAtSuggestedPercent: number | null;
  status: string;
  stock: number | null;
  estimatedDays: number | null;
  priceHistoryCount: number;
  /** Variação % do último preço de venda vs. o anterior (null se não há). */
  lastPriceChangePercent: number | null;
  soldQty: number;
  favorites: number;
  reviewsCount: number;
  /** Popularidade externa 0–100 informada por fonte autorizada (Etapa F). */
  externalPopularity: number | null;
  supplier: ScoreSupplier;
  minMarginPercent: number;
  desiredMarginPercent: number;
}

export type ScoreClass =
  | "Excelente oportunidade"
  | "Boa oportunidade"
  | "Oportunidade moderada"
  | "Não recomendado";

export interface ScoreResult {
  score: number;
  classification: ScoreClass;
  eligible: boolean;
  factors: {
    margem: number;
    procura: number;
    disponibilidade: number;
    prazo: number;
    fornecedor: number;
    historico: number;
    informacao: number;
  };
  marginUsedPercent: number | null;
  reasons: string[];
}

export function scoreProduct(input: ScoreInput): ScoreResult {
  const reasons: string[] = [];

  // ---------- Elegibilidade (regras duras) ----------
  const marginUsed =
    input.marginAtSalePercent ?? input.marginAtSuggestedPercent;
  let eligible = true;
  if (input.costCents + input.shippingCents <= 0) {
    eligible = false;
    reasons.push("custo de aquisição não informado — não dá para calcular o preço");
  }
  if (marginUsed == null) {
    eligible = false;
    reasons.push("sem preço de venda calculável pelo motor de preços");
  }
  if (!input.title.trim() || !input.imageUrl) {
    eligible = false;
    reasons.push("informações insuficientes: título ou imagem faltando");
  }
  if (marginUsed != null && marginUsed <= 0) {
    eligible = false;
    reasons.push("margem não positiva no preço atual");
  }
  if (!input.supplier.active) {
    reasons.push("fornecedor inativo no momento");
  }

  // ---------- Margem (25) ----------
  let margem = 0;
  if (marginUsed != null && marginUsed > 0) {
    const min = input.minMarginPercent;
    const desired = Math.max(input.desiredMarginPercent, min + 1);
    if (marginUsed >= desired) margem = 25;
    else if (marginUsed >= min)
      margem = Math.round(15 + (10 * (marginUsed - min)) / (desired - min));
    else margem = 5;
  }
  if (marginUsed != null && marginUsed < input.minMarginPercent && marginUsed > 0) {
    reasons.push(
      `margem de ${marginUsed.toFixed(1)}% abaixo da mínima de ${input.minMarginPercent}%`,
    );
  }

  // ---------- Procura (20) ----------
  let procura: number;
  if (input.externalPopularity != null) {
    procura = Math.round(
      (20 * Math.min(100, Math.max(0, input.externalPopularity))) / 100,
    );
    reasons.push("procura medida por indicador externo da fonte autorizada");
  } else if (input.soldQty >= 20) procura = 20;
  else if (input.soldQty >= 10) procura = 17;
  else if (input.soldQty >= 5) procura = 14;
  else if (input.soldQty >= 2) procura = 11;
  else if (input.soldQty === 1) procura = 8;
  else if (input.favorites >= 3 || input.reviewsCount >= 2) procura = 8;
  else procura = 4;

  // ---------- Disponibilidade (15) ----------
  let disponibilidade: number;
  switch (input.status) {
    case "ACTIVE":
      if (input.stock == null) disponibilidade = 12;
      else if (input.stock >= 5) disponibilidade = 15;
      else if (input.stock >= 1) disponibilidade = 11;
      else disponibilidade = 2;
      break;
    case "PAUSED":
      disponibilidade = 5;
      break;
    case "DRAFT":
      disponibilidade = 6;
      break;
    default:
      disponibilidade = 0;
  }
  if (input.status === "ACTIVE" && input.stock === 0) {
    reasons.push("produto ativo sem estoque");
  }

  // ---------- Prazo (10) ----------
  let prazo: number;
  if (input.estimatedDays == null) {
    prazo = 3;
    reasons.push("prazo de entrega não definido");
  } else if (input.estimatedDays <= 2) prazo = 10;
  else if (input.estimatedDays <= 5) prazo = 8;
  else if (input.estimatedDays <= 10) prazo = 6;
  else if (input.estimatedDays <= 20) prazo = 4;
  else prazo = 2;

  // ---------- Fornecedor (15) ----------
  let fornecedor = 0;
  if (input.supplier.active) fornecedor += 6;
  switch (input.supplier.integrationMode) {
    case "API_FULL":
      fornecedor += 5;
      break;
    case "API_CATALOG":
      fornecedor += 4;
      break;
    case "MANUAL":
      fornecedor += 2;
      break;
    default:
      fornecedor += 1;
  }
  if (input.supplier.productCount >= 5) fornecedor += 2;
  else if (input.supplier.productCount >= 1) fornecedor += 1;
  if (input.supplier.hasError) {
    fornecedor -= 4;
    reasons.push("fornecedor com erro registrado na última integração");
  }
  if (input.supplier.reliability != null) {
    if (input.supplier.reliability >= 80) {
      fornecedor += 2;
      reasons.push(
        `fornecedor confiável na prática (confiabilidade ${input.supplier.reliability}/100)`,
      );
    } else if (input.supplier.reliability < 50) {
      fornecedor -= 3;
      reasons.push(
        `confiabilidade real do fornecedor baixa (${input.supplier.reliability}/100)`,
      );
    }
  }
  fornecedor = Math.min(15, Math.max(0, fornecedor));

  // ---------- Histórico de preço (5) ----------
  let historico = input.priceHistoryCount >= 2 ? 4 : input.priceHistoryCount === 1 ? 3 : 1;
  if (
    input.lastPriceChangePercent != null &&
    Math.abs(input.lastPriceChangePercent) <= 30
  ) {
    historico = Math.min(5, historico + 1);
  }

  // ---------- Qualidade da informação (10) ----------
  let informacao = 0;
  if (input.imageUrl) informacao += 3;
  if (input.galleryCount >= 2) informacao += 1;
  const descLen = input.description?.trim().length ?? 0;
  if (descLen >= 100) informacao += 2;
  else if (descLen >= 30) informacao += 1;
  if (input.brand) informacao += 1;
  if (input.hasSpecs) informacao += 2;
  if (input.hasCategory) informacao += 1;
  informacao = Math.min(10, informacao);

  const factors = {
    margem,
    procura,
    disponibilidade,
    prazo,
    fornecedor,
    historico,
    informacao,
  };
  const score = Object.values(factors).reduce((a, b) => a + b, 0);

  let classification: ScoreClass;
  if (!eligible) classification = "Não recomendado";
  else if (score >= 75) classification = "Excelente oportunidade";
  else if (score >= 55) classification = "Boa oportunidade";
  else if (score >= 35) classification = "Oportunidade moderada";
  else classification = "Não recomendado";

  // Margem abaixo da mínima limita a classificação.
  if (
    eligible &&
    marginUsed != null &&
    marginUsed < input.minMarginPercent &&
    (classification === "Excelente oportunidade" ||
      classification === "Boa oportunidade")
  ) {
    classification = "Oportunidade moderada";
  }

  return { score, classification, eligible, factors, marginUsedPercent: marginUsed, reasons };
}
