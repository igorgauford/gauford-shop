/**
 * Pergunta secreta de recuperação (Etapa 2) — parte PURA (perguntas
 * e normalização da resposta), segura para importar no navegador.
 * O hash da resposta fica em secret-server.ts (só servidor): a
 * resposta NUNCA é guardada em texto puro.
 */

export const SECRET_QUESTIONS = [
  "Qual o nome do seu primeiro animal de estimação?",
  "Em que cidade a sua mãe nasceu?",
  "Qual o nome da sua primeira escola?",
  "Qual o seu time do coração?",
  "Qual a sua comida favorita?",
] as const;

export function isKnownQuestion(question: string): boolean {
  return (SECRET_QUESTIONS as readonly string[]).includes(question);
}

export function normalizeAnswer(answer: string): string {
  return String(answer || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
