import type { AdminRole } from "@prisma/client";

/**
 * Matriz de permissões do painel (verificada no backend).
 * Financeiro é exclusivo do ADMINISTRADOR, conforme a especificação de
 * privacidade. O esconder itens no menu é só aparência: cada página/ação
 * confere a permissão aqui antes de ler ou gravar qualquer dado.
 */
export type AdminArea =
  | "DASHBOARD"
  | "PEDIDOS"
  | "PRODUTOS"
  | "CATEGORIAS"
  | "CLIENTES"
  | "FORNECEDORES"
  | "IMPORTAR"
  | "SINCRONIZACAO"
  | "ENTREGAS"
  | "FINANCEIRO"
  | "PRECIFICACAO"
  | "AUTOMACOES"
  | "MARKETING"
  | "ATENDIMENTO"
  | "SEGURANCA"
  | "CONFIGURACOES";

const ALL: AdminRole[] = [
  "ADMINISTRADOR",
  "GERENTE",
  "ATENDIMENTO",
  "OPERADOR",
];

const MATRIX: Record<AdminArea, AdminRole[]> = {
  DASHBOARD: ALL,
  PEDIDOS: ["ADMINISTRADOR", "GERENTE", "ATENDIMENTO"],
  PRODUTOS: ["ADMINISTRADOR", "GERENTE", "OPERADOR"],
  CATEGORIAS: ["ADMINISTRADOR", "GERENTE", "OPERADOR"],
  CLIENTES: ["ADMINISTRADOR", "GERENTE", "ATENDIMENTO"],
  FORNECEDORES: ["ADMINISTRADOR", "GERENTE", "OPERADOR"],
  IMPORTAR: ["ADMINISTRADOR", "GERENTE", "OPERADOR"],
  SINCRONIZACAO: ["ADMINISTRADOR", "GERENTE", "OPERADOR"],
  ENTREGAS: ["ADMINISTRADOR", "GERENTE", "ATENDIMENTO", "OPERADOR"],
  FINANCEIRO: ["ADMINISTRADOR"],
  PRECIFICACAO: ["ADMINISTRADOR"],
  AUTOMACOES: ["ADMINISTRADOR", "GERENTE"],
  MARKETING: ["ADMINISTRADOR", "GERENTE"],
  ATENDIMENTO: ["ADMINISTRADOR", "GERENTE", "ATENDIMENTO"],
  SEGURANCA: ["ADMINISTRADOR"],
  CONFIGURACOES: ["ADMINISTRADOR"],
};

export function can(role: AdminRole | undefined | null, area: AdminArea) {
  if (!role) return false;
  return MATRIX[area].includes(role);
}
