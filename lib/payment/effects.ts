import type { Order, OrderItem, Payment } from "@prisma/client";

import { db } from "@/lib/db";
import { sendTelegram } from "@/lib/notify";
import { buildSupplierPurchaseMessage } from "@/lib/orders/fulfillment-message";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

type OrderWithItems = Order & { items: OrderItem[] };

/**
 * Efeitos financeiros de um pagamento CONFIRMADO, compartilhados por todos
 * os gateways (PagBank e NuPay): marca Payment/Order como pagos, lança o
 * financeiro no ledger (idempotente — nunca duplica a venda) e avisa no
 * Telegram com a compra do fornecedor pronta.
 *
 * `feeCents` é a taxa REAL do gateway quando a API a informa (PagBank);
 * quando o gateway não informa a taxa na confirmação (NuPay — a taxa vem
 * nos relatórios de liquidação/conciliação), passe `null`: nenhum
 * lançamento de taxa é criado e o líquido fica em aberto até a conciliação.
 * Pagamento pendente/autorizado NUNCA passa por aqui.
 */
export async function markOrderPaid(
  order: OrderWithItems,
  payment: Payment,
  opts: { providerLabel: string; methodLabel: string; feeCents: number | null },
): Promise<void> {
  await db.payment.update({
    where: { id: payment.id },
    data: {
      status: "PAID",
      feeCents: opts.feeCents,
      netCents:
        opts.feeCents != null ? payment.grossCents - opts.feeCents : null,
    },
  });
  await db.order.update({
    where: { id: order.id },
    data: { status: "PAID" },
  });

  const existingSale = await db.ledgerEntry.findFirst({
    where: { orderId: order.id, type: "SALE" },
    select: { id: true },
  });
  if (!existingSale) {
    const supplierCost = order.items.reduce(
      (acc, i) => acc + i.unitCostCents * i.quantity,
      0,
    );
    const shippingCost = order.items.reduce(
      (acc, i) => acc + i.unitShippingCents * i.quantity,
      0,
    );
    await db.ledgerEntry.createMany({
      data: [
        {
          orderId: order.id,
          paymentId: payment.id,
          type: "SALE",
          amountCents: payment.grossCents,
          realized: true,
          description: `Venda ${order.code} confirmada (${opts.providerLabel})`,
        },
        {
          orderId: order.id,
          type: "SUPPLIER_COST",
          amountCents: -supplierCost,
          realized: false,
          description: `Custo do fornecedor do pedido ${order.code} (comprometido até a compra no fornecedor)`,
        },
        ...(shippingCost > 0
          ? [
              {
                orderId: order.id,
                type: "SHIPPING" as const,
                amountCents: -shippingCost,
                realized: false,
                description: `Frete do fornecedor do pedido ${order.code} (comprometido)`,
              },
            ]
          : []),
        ...(opts.feeCents != null
          ? [
              {
                orderId: order.id,
                paymentId: payment.id,
                type: "GATEWAY_FEE" as const,
                amountCents: -opts.feeCents,
                realized: true,
                description: `Taxa real do ${opts.providerLabel} no pedido ${order.code}`,
              },
            ]
          : []),
      ],
    });
  }

  // Aviso completo no Telegram: a compra no fornecedor pronta para o
  // lojista finalizar em um toque (itens, links, endereço e custo).
  try {
    const full = await db.order.findUnique({
      where: { id: order.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                title: true,
                sourceUrl: true,
                supplier: { select: { name: true } },
              },
            },
          },
        },
      },
    });
    if (full) {
      const expectedCost = order.items.reduce(
        (acc, i) => acc + (i.unitCostCents + i.unitShippingCents) * i.quantity,
        0,
      );
      const base =
        process.env.NEXT_PUBLIC_WEBSITE_URL ||
        "https://gauford-shop.onrender.com";
      await sendTelegram(
        buildSupplierPurchaseMessage(
          {
            code: full.code,
            customerName: full.customerName,
            customerPhone: full.customerPhone,
            addressStreet: full.addressStreet,
            addressNumber: full.addressNumber,
            addressExtra: full.addressExtra,
            addressDistrict: full.addressDistrict,
            addressCity: full.addressCity,
            addressState: full.addressState,
            addressZip: full.addressZip,
            items: full.items.map((it) => ({
              qty: it.quantity,
              title: it.product?.title ?? it.title,
              variantLabel: it.variantLabel,
              colorLabel: it.colorLabel,
              sourceUrl: it.product?.sourceUrl ?? null,
              supplierName: it.product?.supplier?.name ?? null,
            })),
          },
          payment.grossCents,
          expectedCost,
          `${base.replace(/\/$/, "")}/admin/pedidos`,
        ),
      );
    } else {
      throw new Error("pedido nao recarregado");
    }
  } catch {
    await sendTelegram(
      `🛒 Nova venda no marketplace Gauford!\nPedido: ${order.code}\nCliente: ${order.customerName}\nValor: ${brl(payment.grossCents)}\nPagamento: ${opts.methodLabel} confirmado ✅\nPróximo passo: comprar no fornecedor pelo painel.`,
    );
  }
}

/**
 * Efeitos de um pagamento ESTORNADO (idempotente): marca Payment/Order
 * como reembolsados e lança o REFUND no ledger uma única vez.
 */
export async function markOrderRefunded(
  order: OrderWithItems,
  payment: Payment,
  providerLabel: string,
): Promise<void> {
  await db.payment.update({
    where: { id: payment.id },
    data: { status: "REFUNDED" },
  });
  await db.order.update({
    where: { id: order.id },
    data: { status: "REFUNDED" },
  });
  const existingRefund = await db.ledgerEntry.findFirst({
    where: { orderId: order.id, type: "REFUND" },
    select: { id: true },
  });
  if (!existingRefund) {
    await db.ledgerEntry.create({
      data: {
        orderId: order.id,
        paymentId: payment.id,
        type: "REFUND",
        amountCents: -payment.grossCents,
        realized: true,
        description: `Reembolso do pedido ${order.code} (${providerLabel})`,
      },
    });
  }
}

/** Devolve estoque e uso de cupom de um pedido cancelado. */
export async function restoreStockAndCoupon(orderId: number): Promise<void> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) return;
  for (const item of order.items) {
    if (item.productId) {
      const product = await db.marketplaceProduct.findUnique({
        where: { id: item.productId },
        select: { stock: true },
      });
      if (product && product.stock != null) {
        await db.marketplaceProduct.update({
          where: { id: item.productId },
          data: { stock: product.stock + item.quantity },
        });
      }
    }
  }
  if (order.couponCode) {
    await db.coupon.updateMany({
      where: { code: order.couponCode, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
  }
}
