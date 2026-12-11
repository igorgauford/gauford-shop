import { db } from "@/lib/db";
import { sendTelegram } from "@/lib/notify";
import { buildSupplierPurchaseMessage } from "@/lib/orders/fulfillment-message";
import { getPagbankOrder } from "@/lib/payment/pagbank";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Consulta o PagBank e aplica a situação REAL da cobrança ao pedido.
 *
 * É a única porta de confirmação de pagamento do marketplace: o webhook
 * nunca confia no corpo da notificação — ele chama esta função, que
 * reconsulta a API. Todas as transições são idempotentes (webhook repetido
 * não duplica lançamento no livro).
 */
export async function syncOrderPayment(orderId: number): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: true },
  });
  if (!order) return "pedido inexistente";
  const payment = order.payments[0];
  if (!payment?.providerOrderId) return "pagamento sem id no PagBank";

  const remote = await getPagbankOrder(payment.providerOrderId);
  const charge = remote.charges[0];
  if (!charge) return "sem cobranca no PagBank";

  /* ------------------------------ Pago ------------------------------ */
  if (charge.status === "PAID" && payment.status !== "PAID") {
    await db.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        providerChargeId: charge.id,
        feeCents: charge.feeCents ?? null,
        netCents:
          charge.feeCents != null
            ? payment.grossCents - charge.feeCents
            : null,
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
            description: `Venda ${order.code} confirmada (PagBank)`,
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
          ...(charge.feeCents != null
            ? [
                {
                  orderId: order.id,
                  paymentId: payment.id,
                  type: "GATEWAY_FEE" as const,
                  amountCents: -charge.feeCents,
                  realized: true,
                  description: `Taxa real do PagBank no pedido ${order.code}`,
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
          (acc, i) =>
            acc + (i.unitCostCents + i.unitShippingCents) * i.quantity,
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
        `🛒 Nova venda no marketplace Gauford!\nPedido: ${order.code}\nCliente: ${order.customerName}\nValor: ${brl(payment.grossCents)}\nPagamento: Pix (PagBank) confirmado ✅\nPróximo passo: comprar no fornecedor pelo painel.`,
      );
    }
    return "pagamento confirmado";
  }

  /* --------------------------- Reembolsado --------------------------- */
  if (charge.status === "REFUNDED" && payment.status === "PAID") {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "REFUNDED", providerChargeId: charge.id },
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
          description: `Reembolso do pedido ${order.code} (PagBank)`,
        },
      });
    }
    return "reembolso confirmado";
  }

  /* --------------------- Cancelado antes de pagar -------------------- */
  if (
    (charge.status === "CANCELED" || charge.status === "CANCELLED") &&
    payment.status === "PENDING"
  ) {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", providerChargeId: charge.id },
    });
    await db.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    await restoreStockAndCoupon(order.id);
    return "pagamento cancelado";
  }

  if (charge.status === "DECLINED" && payment.status === "PENDING") {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", providerChargeId: charge.id },
    });
    return "pagamento recusado";
  }

  return `sem mudanca (PagBank: ${charge.status})`;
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
