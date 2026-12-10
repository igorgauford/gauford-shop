import { db } from "@/lib/db";

/**
 * Linha de processamento do pedido pago (etapa "preparar para operar").
 *
 * Para cada pedido que já foi pago, acompanha os 9 marcos que garantem
 * que ele chegue ao cliente com o lucro realizado:
 *   1. Pedido pago
 *   2. Fornecedor confirmado (ativo)
 *   3. Produto disponível (existe, não arquivado, estoque suficiente)
 *   4. Custo e frete atualizados (custo atual não subiu vs. o da venda)
 *   5. Margem suficiente (margem atual >= margem mínima configurada)
 *   6. Compra realizada pelo responsável (registrada no pedido)
 *   7. Código de rastreio registrado
 *   8. Pedido entregue
 *   9. Lucro efetivamente realizado (todas as partidas do pedido
 *      realizadas no financeiro — estimado/comprometido não conta)
 *
 * A função de cálculo é pura (recebe objetos simples) para poder ser
 * testada com pedidos sintéticos; `getOrderPipeline` só carrega os
 * dados do banco e aplica o cálculo.
 */

export type CheckpointState = "ok" | "pendente" | "alerta";

export interface Checkpoint {
  key: string;
  label: string;
  state: CheckpointState;
  detail?: string;
}

export interface PipelineItemLike {
  title: string;
  quantity: number;
  unitCostCents: number;
  unitShippingCents: number;
  unitPriceCents: number;
  product: {
    status: string;
    stock: number | null;
    costCents: number;
    shippingCents: number;
    estimatedDays: number | null;
    supplier: { name: string; active: boolean };
  } | null;
}

export interface PipelineOrderLike {
  id: number;
  code: string;
  customerName: string;
  totalCents: number;
  status: string;
  supplierOrderId: string | null;
  trackingCode: string | null;
  updatedAt: Date | string;
  items: PipelineItemLike[];
}

export interface PipelineResult {
  orderId: number;
  code: string;
  customerName: string;
  totalCents: number;
  status: string;
  checkpoints: Checkpoint[];
  /** Índice (0-8) do primeiro marco não concluído; 9 = tudo concluído. */
  stageIndex: number;
  stageLabel: string;
  hasAlert: boolean;
  problems: string[];
  hoursInStage: number;
  stuck: boolean;
  realizedProfitCents: number | null;
}

const STAGE_LABELS = [
  "Aguardando confirmação do pagamento",
  "Confirmar o fornecedor",
  "Confirmar a disponibilidade do produto",
  "Conferir custo e frete",
  "Conferir a margem",
  "Comprar no fornecedor",
  "Registrar o código de rastreio",
  "Aguardar a entrega",
  "Realizar o lucro no financeiro",
  "Concluído",
];

const IN_FLOW = [
  "PAID",
  "SUPPLIER_PENDING",
  "NEEDS_REVIEW",
  "SUPPLIER_ORDERED",
  "SHIPPED",
  "DELIVERED",
];

export function computePipeline(
  order: PipelineOrderLike,
  ledger: { type: string; amountCents: number; realized: boolean }[],
  minMarginPercent: number,
  now: Date = new Date(),
): PipelineResult {
  const problems: string[] = [];
  const items = order.items;

  // 1) Pedido pago — existe partida de venda no financeiro.
  const hasSale = ledger.some((e) => e.type === "SALE");
  const paid: Checkpoint = {
    key: "pago",
    label: "Pedido pago",
    state: hasSale ? "ok" : "alerta",
    detail: hasSale ? undefined : "pagamento sem registro de venda no financeiro",
  };
  if (!hasSale) problems.push("pedido sem registro de venda no financeiro");

  // 2) Fornecedor confirmado — todos os itens com fornecedor ativo.
  let supplierState: CheckpointState = "ok";
  for (const it of items) {
    if (!it.product) continue; // tratado no marco 3
    if (!it.product.supplier.active) {
      supplierState = "alerta";
      problems.push(`fornecedor ${it.product.supplier.name} está inativo`);
    }
  }
  const supplier: Checkpoint = {
    key: "fornecedor",
    label: "Fornecedor confirmado",
    state: supplierState,
  };

  // 3) Produto disponível — existe, não arquivado, estoque suficiente.
  let availabilityState: CheckpointState = "ok";
  for (const it of items) {
    if (!it.product) {
      availabilityState = "alerta";
      problems.push(`produto removido do catálogo: ${it.title}`);
    } else if (it.product.status === "ARCHIVED") {
      availabilityState = "alerta";
      problems.push(`produto arquivado após a venda: ${it.title}`);
    } else if (it.product.stock != null && it.product.stock < it.quantity) {
      availabilityState = "alerta";
      problems.push(
        `estoque insuficiente de "${it.title}": ${it.product.stock} em estoque, ${it.quantity} vendidos`,
      );
    }
  }
  const availability: Checkpoint = {
    key: "produto",
    label: "Produto disponível",
    state: availabilityState,
  };

  // 4) Custo e frete atualizados — custo atual não pode ter subido.
  let costState: CheckpointState = "ok";
  for (const it of items) {
    if (!it.product) continue;
    const current = it.product.costCents + it.product.shippingCents;
    const snapshot = it.unitCostCents + it.unitShippingCents;
    if (current > snapshot) {
      costState = "alerta";
      problems.push(
        `custo de "${it.title}" subiu após a venda (era ${(snapshot / 100).toFixed(2).replace(".", ",")}, agora ${(current / 100).toFixed(2).replace(".", ",")})`,
      );
    }
  }
  const cost: Checkpoint = {
    key: "custo",
    label: "Custo e frete atualizados",
    state: costState,
  };

  // 5) Margem suficiente — com o custo ATUAL contra a margem mínima.
  let marginState: CheckpointState = "ok";
  for (const it of items) {
    if (!it.product || it.unitPriceCents <= 0) continue;
    const current = it.product.costCents + it.product.shippingCents;
    const margin = ((it.unitPriceCents - current) / it.unitPriceCents) * 100;
    if (margin < minMarginPercent) {
      marginState = "alerta";
      problems.push(
        `margem atual de "${it.title}" é ${margin.toFixed(1)}% (mínimo: ${minMarginPercent}%)`,
      );
    }
  }
  const margin: Checkpoint = {
    key: "margem",
    label: "Margem suficiente",
    state: marginState,
  };

  // 6) Compra realizada pelo responsável — registrada no pedido.
  const bought =
    order.supplierOrderId != null ||
    ["SUPPLIER_ORDERED", "SHIPPED", "DELIVERED"].includes(order.status);
  const purchase: Checkpoint = {
    key: "compra",
    label: "Compra realizada no fornecedor",
    state: bought ? "ok" : "pendente",
  };

  // 7) Código de rastreio registrado.
  let trackingState: CheckpointState = order.trackingCode ? "ok" : "pendente";
  if (!order.trackingCode && order.status === "SHIPPED") {
    trackingState = "alerta";
    problems.push("pedido enviado sem código de rastreio registrado");
  }
  const tracking: Checkpoint = {
    key: "rastreio",
    label: "Código de rastreio registrado",
    state: trackingState,
  };

  // 8) Pedido entregue.
  const delivered: Checkpoint = {
    key: "entrega",
    label: "Pedido entregue",
    state: order.status === "DELIVERED" ? "ok" : "pendente",
  };

  // 9) Lucro efetivamente realizado — TODAS as partidas realizadas.
  let profit: Checkpoint;
  let realizedProfitCents: number | null = null;
  if (ledger.length === 0) {
    profit = { key: "lucro", label: "Lucro efetivamente realizado", state: "pendente" };
  } else if (ledger.every((e) => e.realized)) {
    realizedProfitCents = ledger.reduce((acc, e) => acc + e.amountCents, 0);
    profit = { key: "lucro", label: "Lucro efetivamente realizado", state: "ok" };
  } else {
    profit = { key: "lucro", label: "Lucro efetivamente realizado", state: "pendente" };
  }

  const checkpoints = [
    paid,
    supplier,
    availability,
    cost,
    margin,
    purchase,
    tracking,
    delivered,
    profit,
  ];
  const firstOpen = checkpoints.findIndex((c) => c.state !== "ok");
  const stageIndex = firstOpen === -1 ? 9 : firstOpen;
  const updated =
    order.updatedAt instanceof Date ? order.updatedAt : new Date(order.updatedAt);
  const hoursInStage = Math.max(
    0,
    Math.floor((now.getTime() - updated.getTime()) / 3_600_000),
  );

  return {
    orderId: order.id,
    code: order.code,
    customerName: order.customerName,
    totalCents: order.totalCents,
    status: order.status,
    checkpoints,
    stageIndex,
    stageLabel: STAGE_LABELS[stageIndex],
    hasAlert: checkpoints.some((c) => c.state === "alerta"),
    problems,
    hoursInStage,
    stuck: order.status !== "DELIVERED" && hoursInStage >= 48,
    realizedProfitCents,
  };
}

export interface PipelineSummary {
  active: PipelineResult[];
  alerts: number;
  stuck: number;
  inProgress: number;
}

/** Carrega os pedidos pagos em fluxo e calcula a linha de processamento. */
export async function getOrderPipeline(): Promise<PipelineSummary> {
  const config = await db.pricingConfig.findUnique({ where: { id: 1 } });
  const minMargin = config?.minMarginPercent ?? 0;

  const orders = await db.order.findMany({
    where: { status: { in: IN_FLOW as never[] } },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: {
      items: {
        include: {
          product: { include: { supplier: true } },
        },
      },
    },
  });
  if (orders.length === 0) {
    return { active: [], alerts: 0, stuck: 0, inProgress: 0 };
  }

  const entries = await db.ledgerEntry.findMany({
    where: { orderId: { in: orders.map((o) => o.id) } },
    select: { orderId: true, type: true, amountCents: true, realized: true },
  });
  const byOrder = new Map<number, typeof entries>();
  for (const e of entries) {
    if (e.orderId == null) continue;
    const list = byOrder.get(e.orderId) ?? [];
    list.push(e);
    byOrder.set(e.orderId, list);
  }

  const results = orders.map((o) =>
    computePipeline(
      o as unknown as PipelineOrderLike,
      (byOrder.get(o.id) ?? []).map((e) => ({
        type: e.type as string,
        amountCents: e.amountCents,
        realized: e.realized,
      })),
      minMargin,
    ),
  );

  // Alertas primeiro; depois os parados; depois os mais antigos na
  // etapa. Pedidos concluídos (entregue + lucro realizado) vão por
  // último, para nunca taparem quem ainda está em processamento.
  results.sort((a, b) => {
    const doneA = a.stageIndex >= 9 ? 1 : 0;
    const doneB = b.stageIndex >= 9 ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    if (a.hasAlert !== b.hasAlert) return a.hasAlert ? -1 : 1;
    if (a.stuck !== b.stuck) return a.stuck ? -1 : 1;
    return b.hoursInStage - a.hoursInStage;
  });

  return {
    active: results,
    alerts: results.filter((r) => r.hasAlert).length,
    stuck: results.filter((r) => r.stuck).length,
    inProgress: results.filter((r) => r.status !== "DELIVERED").length,
  };
}
