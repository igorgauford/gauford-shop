import { db } from "@/lib/db";

/**
 * Métricas REAIS de desempenho de um fornecedor (Etapa E), calculadas
 * só de dados que a loja já registrou: pedidos entregues, pedidos
 * pagos e depois cancelados/reembolsados, prazos prometidos nos
 * produtos e o histórico de integrações (logs). Sem dado, a métrica é
 * null e a tela mostra "sem dados" — nada é estimado ou inventado.
 *
 * Tempo até a entrega: pedidos não guardam um carimbo próprio de
 * entrega; usa-se a última atualização do pedido ENTREGUE menos a
 * criação — é o melhor dado real disponível e a tela diz isso.
 */

export interface SupplierMetricsInput {
  deliveredOrders: { createdAt: Date; updatedAt: Date }[];
  /** Pedidos com pagamento confirmado (PAID) e status CANCELLED/REFUNDED. */
  paidThenCancelled: number;
  /** estimatedDays dos produtos não arquivados (null = sem prazo). */
  promisedDays: (number | null)[];
  logsTotal30d: number;
  logsErrors30d: number;
  logsWarns30d: number;
  hasLastError: boolean;
}

export interface SupplierMetrics {
  deliveredCount: number;
  avgRealDeliveryDays: number | null;
  avgPromisedDays: number | null;
  paidThenCancelled: number;
  /** % de cancelamento após pagamento sobre (entregues + cancelados). */
  cancelRatePercent: number | null;
  logsTotal30d: number;
  logsErrors30d: number;
  logsWarns30d: number;
  /** % de logs de erro sobre o total (30 dias). */
  failureRatePercent: number | null;
  /** 0–100, ou null quando não há dado nenhum para julgar. */
  reliability: number | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeSupplierMetrics(
  input: SupplierMetricsInput,
): SupplierMetrics {
  const deliveredCount = input.deliveredOrders.length;
  const avgRealDeliveryDays =
    deliveredCount > 0
      ? round1(
          input.deliveredOrders.reduce(
            (a, o) => a + (o.updatedAt.getTime() - o.createdAt.getTime()) / 86400000,
            0,
          ) / deliveredCount,
        )
      : null;

  const promised = input.promisedDays.filter(
    (d): d is number => d != null && d > 0,
  );
  const avgPromisedDays =
    promised.length > 0
      ? round1(promised.reduce((a, d) => a + d, 0) / promised.length)
      : null;

  const resolved = deliveredCount + input.paidThenCancelled;
  const cancelRatePercent =
    resolved > 0 ? round1((input.paidThenCancelled / resolved) * 100) : null;

  const failureRatePercent =
    input.logsTotal30d > 0
      ? round1((input.logsErrors30d / input.logsTotal30d) * 100)
      : null;

  let reliability: number | null = null;
  if (resolved > 0 || input.logsTotal30d > 0) {
    let r = 100;
    if (failureRatePercent != null) r -= (failureRatePercent / 100) * 50;
    if (cancelRatePercent != null) r -= (cancelRatePercent / 100) * 40;
    if (input.hasLastError) r -= 10;
    reliability = Math.max(0, Math.min(100, Math.round(r)));
  }

  return {
    deliveredCount,
    avgRealDeliveryDays,
    avgPromisedDays,
    paidThenCancelled: input.paidThenCancelled,
    cancelRatePercent,
    logsTotal30d: input.logsTotal30d,
    logsErrors30d: input.logsErrors30d,
    logsWarns30d: input.logsWarns30d,
    failureRatePercent,
    reliability,
  };
}

export async function getSupplierMetrics(
  supplierId: number,
): Promise<SupplierMetrics> {
  const since = new Date(Date.now() - 30 * 86400000);
  const [supplier, delivered, paidThenCancelled, products, logs] =
    await Promise.all([
      db.supplier.findUnique({
        where: { id: supplierId },
        select: { lastError: true },
      }),
      db.order.findMany({
        where: { supplierId, status: "DELIVERED" },
        select: { createdAt: true, updatedAt: true },
        take: 500,
      }),
      db.order.count({
        where: {
          supplierId,
          status: { in: ["CANCELLED", "REFUNDED"] },
          payments: { some: { status: "PAID" } },
        },
      }),
      db.marketplaceProduct.findMany({
        where: { supplierId, status: { not: "ARCHIVED" } },
        select: { estimatedDays: true },
      }),
      db.integrationLog.findMany({
        where: { supplierId, createdAt: { gte: since } },
        select: { level: true },
        take: 1000,
      }),
    ]);

  return computeSupplierMetrics({
    deliveredOrders: delivered,
    paidThenCancelled,
    promisedDays: products.map((p) => p.estimatedDays),
    logsTotal30d: logs.length,
    logsErrors30d: logs.filter((l) => l.level === "ERROR").length,
    logsWarns30d: logs.filter((l) => l.level === "WARN").length,
    hasLastError: !!supplier?.lastError,
  });
}
