/**
 * Limpeza do feed do Google Merchant Center — 2026-12-16.
 *
 * Contexto: conta 5931012367 suspensa por "deturpação"; antes de pedir a
 * análise única ao Google, o feed precisa estar impecável. Decisão do Igor
 * (2026-12-16 16:03): limpar o feed todo, inclusive os itens sinalizados
 * com sobreposição promocional na imagem, farma pet e suplementos
 * proibidos — excluindo-os SOMENTE do feed do Google (os produtos
 * continuam ACTIVE e vendendo normalmente no site).
 *
 * 1) sanitizeDescription: remove a promessa "com nota fiscal" das
 *    descrições. A emissão de NF não é garantida em toda venda (há
 *    reclamações registradas de fornecedor sem NF), então prometer NF é
 *    risco direto de deturpação. A frase vem do texto-base do produto no
 *    banco; a remoção é feita na renderização (feeds e página do produto)
 *    até a correção definitiva no banco.
 *
 * 2) Listas de exclusão do feed Google (somente Google — Meta/TikTok não
 *    são afetados):
 *    - FARMA PET: medicamentos veterinários (antiparasitários orais e
 *      tópicos, vermífugos, pipetas e creme medicamentoso) identificados
 *      pelo título no catálogo ao vivo de 2026-12-16. O Merchant não
 *      aceita esse tipo de produto no feed.
 *    - SUPLEMENTOS: linha magnésio/melatonina (produtos de "sono") —
 *      melatonina e magnésio L-treonato/sleep são sinalizados como
 *      suplementos proibidos pelo Google.
 *    - OVERLAY: imagens de capa com texto promocional sobreposto,
 *      identificadas por OCR (tesseract) sobre as imagens do feed ao
 *      vivo de 2026-12-16, procurando selos/frases promocionais
 *      (%, OFF, frete grátis, promoção, preço etc.). O Google reprova
 *      imagem com sobreposição promocional.
 */

/** Remove a promessa de nota fiscal e limpa a pontuação resultante. */
export function sanitizeDescription(text: string): string {
  if (!text) return text;
  let out = text;
  // Forma registrada no catálogo: "..., lacrado e com nota fiscal." /
  // "..., novo e com nota fiscal" / "..., novas e com nota fiscal".
  out = out.replace(/\s*(?:,|\se)\s*com\s+nota\s+fiscal/gi, "");
  // Rede de segurança: se ainda restar "nota fiscal" (outra redação),
  // remove a frase inteira que contém a promessa.
  if (/nota\s+fiscal/i.test(out)) {
    out = out
      .split(/(?<=[.!?])\s+/)
      .filter((sentence) => !/nota\s+fiscal/i.test(sentence))
      .join(" ");
  }
  // Limpeza de artefatos: espaços duplos, espaço antes de pontuação,
  // vírgula pendurada antes de ponto.
  out = out
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/,\s*([.!?])/g, "$1")
    .trim();
  return out;
}

/** Medicamentos veterinários — fora do feed Google, ativos no site. */
export const GOOGLE_FEED_EXCLUDED_FARMA_PET: string[] = [
  "PE-008", // Coleira Antipulgas World Dug's 56cm para Cães
  "PE-009", // Frontline Top Spot para Gatos — 1 Unidade
  "PE-010", // Advocate Elanco 0,8mL Gatos 4 a 8 Kg — 3 Bisnagas
  "PE-011", // Advocate Elanco 0,4mL Gatos até 4 Kg — 3 Bisnagas
  "PE-012", // Antipulgas E Carrapatos Nexgard 4 A 10kg Com 1 Comp
  "PE-013", // Nexgard Cão 10 A 25kg Com 1 Nex Gard
  "PE-014", // Vermex 20 ml - Vermífugo Para Cães e Gatos filhotes
  "PE-015", // 02 Coleira Cães Antipulgas E Carrapatos Dugs 56cm
  "PE-016", // Coleira Cães Antipulgas E Carrapatos Dugs 56cm World
  "PE-019", // Anti Pulgas Pipeta TEA Gatos 4,1 a 8kg 1ml
  "PE-022", // Nexgard Spectra Cães De 3,6 A 7,5kg
  "PE-023", // Nexgard Spectra Cães De 7,6 A 15kg
  "PE-024", // Ivercanis 3mg 6mg 12mg Antiparasitário Sarnas Cães
  "PE-025", // Avitrin Coveli Todos os Modelos
  "PE-028", // Nexgard Cão 25 A 50kg Com 1 Nex Gard
  "PE-029", // Nexgard Spectra Cães De 30,1 A 60kg
  "PE-030", // Vermicats 600MG 4 Comprimidos Vermífugo Para Gatos
  "PE-037", // NexGard Antipulgas e Carrapatos para Cães - 1 Tablete
  "PE-041", // Nexgard Spectra 2kg a 60kg 1 Tablete Antipulgas
  "PE-048", // Neodexa F Creme 15G
];

/** Linha magnésio/melatonina (sono) — fora do feed Google, ativos no site. */
export const GOOGLE_FEED_EXCLUDED_SUPLEMENTOS: string[] = [
  "SF-015", // Kit 2x Magnésio e Inositol 210g Bodyaction
  "SF-016", // Kit 3x Magnésio e Inositol Taurina Melatonina 210g Bodyaction
  "SF-017", // Magnésio e Inositol 210g Bodyaction
  "SF-028", // Kit 10 Sachês Magnésio e Inositol Dose Única 7g Bodyaction
  "SF-034", // Pro3 Magnésio AlwaysFit 60 Cápsulas — Dimalato e Quelato
  "SF-038", // Kit 3x Pro3 Magnésio + Melatonina AlwaysFit 180 Cápsulas
];

/**
 * Imagens com sobreposição promocional (OCR sobre o feed ao vivo de
 * 2026-12-16) — fora do feed Google, ativos no site.
 * Lista preenchida pela varredura OCR; ver relatório
 * limpeza-feed-merchant-2026-12-16.md.
 */
export const GOOGLE_FEED_EXCLUDED_OVERLAY: string[] = [
  "AK-001", "AU-026", "AU-032", "AU-042", "AU-046", "BQ-019", "BQ-020",
  "BQ-027", "BZ-002", "BZ-003", "BZ-004", "BZ-005", "BZ-007", "BZ-008",
  "BZ-009", "BZ-010", "BZ-011", "BZ-034", "BZ-037", "BZ-038", "BZ-040",
  "CO-001", "CO-002", "CO-003", "CO-005", "CO-007", "CO-012", "CO-014",
  "CO-016", "CO-018", "CO-019", "CO-021", "CO-023", "CO-025", "DM-001",
  "DM-002", "EL-031", "ES-007", "ES-023", "ES-024", "ES-033", "IL-006",
  "IL-015", "IL-017", "IL-028", "MD-007", "NT-007", "NT-009", "NT-010",
  "NT-014", "NT-016", "NT-025", "NT-026", "NT-027", "PE-005", "PE-020",
  "PE-021", "PP-024", "PV-001", "PV-002", "PV-021", "QCY-001", "QCY-002",
  "QCY-003", "QCY-004", "QCY-005", "QCY-006", "QCY-007", "QCY-008",
  "QCY-009", "RA-017", "RA-018", "RA-024", "SF-045", "TW-030", "VG-005",
  "VG-020", "VG-021"
];

/** Conjunto único de SKUs fora do feed do Google. */
export const GOOGLE_FEED_EXCLUDED_SKUS: ReadonlySet<string> = new Set([
  ...GOOGLE_FEED_EXCLUDED_FARMA_PET,
  ...GOOGLE_FEED_EXCLUDED_SUPLEMENTOS,
  ...GOOGLE_FEED_EXCLUDED_OVERLAY,
]);
