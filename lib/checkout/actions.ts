"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { createPagbankPixOrder, pagbankEnv } from "@/lib/payment/pagbank";
import { restoreStockAndCoupon } from "@/lib/payment/sync";

function orderCode(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `GF-${stamp}${rand}`;
}

function siteBase(): string {
  const raw = process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

export async function createMarketplaceOrder(formData: FormData) {
  const productId = Number(formData.get("produto"));
  const qty = Math.max(1, Number(formData.get("qtd") || 1));
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim() || null;
  const taxId = String(formData.get("taxId") || "").replace(/\D/g, "");
  const zip = String(formData.get("zip") || "").trim();
  const street = String(formData.get("street") || "").trim();
  const number = String(formData.get("number") || "").trim();
  const extra = String(formData.get("extra") || "").trim() || null;
  const district = String(formData.get("district") || "").trim() || null;
  const city = String(formData.get("city") || "").trim();
  const state = String(formData.get("state") || "").trim().toUpperCase();
  const couponCode = String(formData.get("coupon") || "").trim().toUpperCase();

  const back = `/checkout?produto=${productId}&qtd=${qty}`;
  if (!name || !email.includes("@") || taxId.length !== 11 || !street || !number || !city || state.length !== 2 || !zip) {
    redirect(`${back}&erro=dados`);
  }

  const product = await db.marketplaceProduct.findUnique({
    where: { id: productId },
  });
  if (!product || product.status !== "ACTIVE") {
    redirect("/loja?erro=indisponivel");
  }
  if (product.stock != null && product.stock < qty) {
    redirect(`${back}&erro=estoque`);
  }

  const subtotal = product.salePriceCents * qty;
  let discount = 0;
  let coupon = null as null | { id: number; code: string };
  if (couponCode) {
    const found = await db.coupon.findUnique({ where: { code: couponCode } });
    if (
      found &&
      found.active &&
      (!found.expiresAt || found.expiresAt >= new Date()) &&
      (found.maxUses == null || found.usedCount < found.maxUses)
    ) {
      discount =
        found.type === "PERCENT"
          ? Math.floor((subtotal * found.value) / 100)
          : Math.min(found.value, subtotal);
      coupon = { id: found.id, code: found.code };
    } else {
      redirect(`${back}&erro=cupom`);
    }
  }
  const total = subtotal - discount;

  const session = getCustomerSession();
  const code = orderCode();

  const order = await db.order.create({
    data: {
      code,
      customerId: session?.customerId ?? null,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      addressStreet: street,
      addressNumber: number,
      addressExtra: extra,
      addressDistrict: district,
      addressCity: city,
      addressState: state,
      addressZip: zip,
      supplierId: product.supplierId,
      subtotalCents: subtotal,
      shippingCents: 0,
      discountCents: discount,
      couponCode: coupon?.code ?? null,
      totalCents: total,
      status: "PENDING_PAYMENT",
      items: {
        create: {
          productId: product.id,
          title: product.title,
          quantity: qty,
          unitCostCents: product.costCents,
          unitShippingCents: product.shippingCents,
          unitPriceCents: product.salePriceCents,
        },
      },
      payments: {
        create: {
          provider: "PAGBANK",
          referenceId: code,
          method: "PIX",
          status: "PENDING",
          grossCents: total,
        },
      },
    },
    include: { payments: true },
  });

  // Reserva de estoque e uso do cupom.
  if (product.stock != null) {
    await db.marketplaceProduct.update({
      where: { id: product.id },
      data: { stock: product.stock - qty },
    });
  }
  if (coupon) {
    await db.coupon.update({
      where: { id: coupon.id },
      data: { usedCount: { increment: 1 } },
    });
  }

  const token = (process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN || "").trim();
  // Base pública: prefere o host real da requisição (a variável
  // NEXT_PUBLIC_WEBSITE_URL pode faltar ou estar errada no servidor).
  let base = siteBase();
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    const proto = h.get("x-forwarded-proto") || "https";
    if (host && !host.includes("localhost")) {
      base = `${proto}://${host}/`;
    }
  } catch {
    // fora de um request: mantém o siteBase()
  }
  const notificationUrl =
    `${base}api/payment/marketplace` +
    (token ? `?auth=${encodeURIComponent(token)}` : "");

  try {
    const remote = await createPagbankPixOrder({
      referenceId: code,
      customerName: name,
      customerEmail: email,
      customerTaxId: taxId,
      items: [
        { name: product.title, quantity: qty, unitAmountCents: product.salePriceCents },
      ],
      totalCents: total,
      notificationUrl,
    });
    await db.payment.update({
      where: { id: order.payments[0].id },
      data: {
        providerOrderId: remote.id,
        pixCopyPaste: remote.qrText ?? null,
        pixQrImageUrl: remote.qrImageUrl ?? null,
        expiresAt: remote.qrExpiresAt ? new Date(remote.qrExpiresAt) : null,
      },
    });
    await db.integrationLog.create({
      data: {
        supplierId: product.supplierId,
        scope: "payment",
        level: "INFO",
        message: `Pedido ${code} criado; Pix gerado no PagBank (${pagbankEnv()}).`,
      },
    });
  } catch (error) {
    // Registra o motivo real (visível em Sincronização) e desfaz a reserva
    // para não deixar pedido órfão sem Pix.
    await db.integrationLog
      .create({
        data: {
          supplierId: product.supplierId,
          scope: "payment",
          level: "ERROR",
          message: `Falha ao gerar o Pix do pedido ${code} (${pagbankEnv()}): ${
            error instanceof Error ? error.message : "erro desconhecido"
          } | url: ${notificationUrl.replace(token, "***")} | tokenLen: ${token.length}`,
        },
      })
      .catch(() => undefined);
    await restoreStockAndCoupon(order.id).catch(() => undefined);
    await db.payment.delete({ where: { id: order.payments[0].id } });
    await db.orderItem.deleteMany({ where: { orderId: order.id } });
    await db.order.delete({ where: { id: order.id } });
    redirect(`${back}&erro=pagbank`);
  }

  redirect(`/checkout/sucesso?pedido=${code}`);
}
