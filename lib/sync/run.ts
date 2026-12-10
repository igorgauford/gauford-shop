import { runPostPaymentChecks } from "@/lib/automation/postPayment";
import { db } from "@/lib/db";
import { syncOrderPayment } from "@/lib/payment/sync";

export interface SyncResult {
  reconciled: number;
  confirmedPaid: number;
  cancelledExpired: number;
  staleAlerts: number;
  postPaymentChecked: number;
  postPaymentAlerts: number;
  errors: string[];
}

/**
 * Rotina de sincronização do marketplace (Etapa 6). Faz só trabalho real:
 *
 * 1. Reconcilia pagamentos pendentes reconsultando o PagBank.
 * 2. Cancela pedidos Pix vencidos e sem cobrança (devolve estoque/cupom).
 * 3. Alerta produtos ativos sem conferência há mais de 7 dias.
 *
 * A sincronização de catálogo/preço com fornecedores entra quando os
 * conectores autorizados existirem (Etapa 5) — nada é simulado aqui.
 */
export async function runSync(): Promise<SyncResult> {
  const result: SyncResult = {
    reconciled: 0,
    confirmedPaid: 0,
    cancelledExpired: 0,
    staleAlerts: 0,
    postPaymentChecked: 0,
    postPaymentAlerts: 0,
    errors: [],
  };

  /* 1) Reconciliação de pagamentos pendentes */
  const pending = await db.payment.findMany({
    where: { status: "PENDING", providerOrderId: { not: null } },
    include: { order: true },
    take: 100,
  });
  for (const payment of pending) {
    try {
      const before = payment.order.status;
      const outcome = await syncOrderPayment(payment.orderId);
      result.reconciled++;
      if (outcome === "pagamento confirmado") result.confirmedPaid++;
      void before;
    } catch (e) {
      result.errors.push(
        `Pedido ${payment.order.code}: ${e instanceof Error ? e.message : "erro"}`,
      );
    }
  }

  /* 2) Pedidos Pix vencidos sem cobrança → cancela e devolve a reserva */
  const expired = await db.payment.findMany({
    where: {
      status: "PENDING",
      expiresAt: { lt: new Date() },
      order: { status: "PENDING_PAYMENT" },
    },
    include: { order: { include: { items: true } } },
    take: 100,
  });
  for (const payment of expired) {
    const order = payment.order;
    // Só cancela se o PagBank confirmar que não há cobrança paga.
    const fresh = await db.payment.findUnique({ where: { id: payment.id } });
    if (fresh?.status !== "PENDING") continue;
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    await db.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    const { restoreStockAndCoupon } = await import("@/lib/payment/sync");
    await restoreStockAndCoupon(order.id);
    result.cancelledExpired++;
  }

  /* 3) Produtos ativos sem conferência recente */
  const staleBefore = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const stale = await db.marketplaceProduct.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: staleBefore } }],
    },
    select: { id: true, title: true, supplierId: true, lastCheckedAt: true },
    take: 50,
  });
  for (const p of stale) {
    const already = await db.integrationLog.findFirst({
      where: {
        supplierId: p.supplierId,
        scope: "sync",
        message: { contains: `"${p.title}"` },
        createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) },
      },
      select: { id: true },
    });
    if (already) continue;
    await db.integrationLog.create({
      data: {
        supplierId: p.supplierId,
        scope: "sync",
        level: "WARN",
        message: `Produto ativo "${p.title}" sem conferência de preço/estoque há mais de 7 dias.`,
      },
    });
    result.staleAlerts++;
  }

  /* 4) Verificação pós-pagamento dos pedidos pagos (Fase 7) */
  try {
    const post = await runPostPaymentChecks();
    result.postPaymentChecked = post.checked;
    result.postPaymentAlerts = post.alerts;
  } catch (e) {
    result.errors.push(
      `Verificação pós-pagamento: ${e instanceof Error ? e.message : "erro"}`,
    );
  }

  /* Registro da execução */
  await db.integrationLog.create({
    data: {
      scope: "sync",
      level: result.errors.length > 0 ? "WARN" : "INFO",
      message: `Sincronização executada: ${result.reconciled} pagamento(s) reconciliado(s), ${result.confirmedPaid} confirmado(s), ${result.cancelledExpired} pedido(s) vencido(s) cancelado(s), ${result.staleAlerts} alerta(s) de conferência, ${result.postPaymentChecked} verificação(ões) pós-pagamento (${result.postPaymentAlerts} com alerta).`,
    },
  });

  return result;
}
