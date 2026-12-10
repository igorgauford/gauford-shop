import { db } from "@/lib/db";

export interface PostPaymentResult {
  checked: number;
  ok: number;
  alerts: number;
}

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Verificação pós-pagamento (Fase 7).
 *
 * Para cada pedido PAGO que ainda não foi comprado no fornecedor, confere
 * com os dados ATUAIS do catálogo: fornecedor ativo, produto existente,
 * custo atual vs. custo do momento da venda, margem recalculada contra a
 * margem mínima configurada e prazo de entrega definido. O resultado fica
 * registrado no histórico (IntegrationLog, escopo "automation") e os
 * problemas viram alerta — nada é comprado automaticamente: quem decide e
 * compra é a operação, na fila de processamento de Pedidos, porque as APIs
 * autorizadas dos marketplaces não permitem compra em nome do cliente.
 */
export async function runPostPaymentChecks(): Promise<PostPaymentResult> {
  const result: PostPaymentResult = { checked: 0, ok: 0, alerts: 0 };
  const config = await db.pricingConfig.findUnique({ where: { id: 1 } });
  const minMargin = config?.minMarginPercent ?? 0;

  const orders = await db.order.findMany({
    where: { status: "PAID" },
    include: {
      items: {
        include: { product: { include: { supplier: true } } },
      },
    },
    take: 100,
    orderBy: { createdAt: "asc" },
  });

  for (const order of orders) {
    result.checked++;
    const problems: string[] = [];
    for (const item of order.items) {
      const p = item.product;
      if (!p) {
        problems.push(`produto removido do catálogo: ${item.title}`);
        continue;
      }
      if (!p.supplier.active) {
        problems.push(`fornecedor ${p.supplier.name} está inativo`);
      }
      if (p.status === "ARCHIVED") {
        problems.push(`produto arquivado após a venda: ${item.title}`);
      }
      const currentCost = p.costCents + p.shippingCents;
      const snapshotCost = item.unitCostCents + item.unitShippingCents;
      if (currentCost > snapshotCost) {
        problems.push(
          `custo de "${item.title}" subiu de ${brl(snapshotCost)} para ${brl(currentCost)}`,
        );
      }
      if (item.unitPriceCents > 0) {
        const margin =
          ((item.unitPriceCents - currentCost) / item.unitPriceCents) * 100;
        if (margin < minMargin) {
          problems.push(
            `margem atual de "${item.title}" é ${margin.toFixed(1)}% (mínimo configurado: ${minMargin}%)`,
          );
        }
      }
      if (p.estimatedDays == null) {
        problems.push(`prazo de entrega não definido em "${item.title}"`);
      }
    }

    const isAlert = problems.length > 0;
    const message = isAlert
      ? `[ALERTA] ${order.code}: ${problems.join("; ")}`
      : `[OK] ${order.code}: disponibilidade, custo, margem e prazo conferidos — pronto para a compra no fornecedor.`;
    // Não repete o mesmo registro: só grava quando o veredito muda.
    const last = await db.integrationLog.findFirst({
      where: { scope: "automation", message: { contains: order.code } },
      orderBy: { createdAt: "desc" },
    });
    if (last?.message === message) {
      if (isAlert) result.alerts++;
      else result.ok++;
      continue;
    }

    await db.integrationLog.create({
      data: {
        supplierId: order.supplierId,
        scope: "automation",
        level: isAlert ? "ERROR" : "INFO",
        message,
      },
    });
    if (isAlert) result.alerts++;
    else result.ok++;
  }

  return result;
}
