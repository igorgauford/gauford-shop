"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { parseColors, parseVariants, readCart, writeCart } from "@/lib/cart";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { decryptCpf } from "@/lib/customers/crypto";
import { db } from "@/lib/db";
import {
  createPagbankCardOrder,
  createPagbankPixOrder,
  pagbankEnv,
} from "@/lib/payment/pagbank";
import {
  createNupaySession,
  nupayEnabled,
  nupayEnv,
} from "@/lib/payment/nupay";
import {
  createNowpaymentsInvoice,
  nowpaymentsEnabled,
} from "@/lib/payment/nowpayments";
import {
  createMercadopagoPreference,
  mercadopagoEnabled,
} from "@/lib/payment/mercadopago";
import { pixDiscountCents } from "@/lib/checkout/pix-discount";
import { restoreStockAndCoupon, syncOrderPayment } from "@/lib/payment/sync";

function orderCode(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `GF-${stamp}${rand}`;
}

function siteBase(): string {
  const raw = process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

type ProductRow = NonNullable<
  Awaited<ReturnType<typeof db.marketplaceProduct.findUnique>>
>;
type Line = {
  product: ProductRow;
  qty: number;
  variant?: string;
  color?: string;
};

export async function createMarketplaceOrder(formData: FormData) {
  const singleId = Number(formData.get("produto") || 0);
  const singleQty = Math.max(1, Number(formData.get("qtd") || 1));
  const singleVariantRaw = String(formData.get("variant") || "").trim();
  const singleColorRaw = String(formData.get("color") || "").trim();
  const couponCode = String(formData.get("coupon") || "").trim().toUpperCase();
  const payMethodRaw = String(formData.get("payMethod") || "PIX");
  const payMethod =
    payMethodRaw === "CREDIT_CARD"
      ? "CREDIT_CARD"
      : payMethodRaw === "NUPAY" && nupayEnabled()
        ? "NUPAY"
        : payMethodRaw === "CRYPTO" && nowpaymentsEnabled()
          ? "CRYPTO"
          : payMethodRaw === "MERCADOPAGO" && mercadopagoEnabled()
            ? "MERCADOPAGO"
            : "PIX";

  const back = singleId
    ? `/checkout?produto=${singleId}&qtd=${singleQty}${
        singleVariantRaw
          ? `&variant=${encodeURIComponent(singleVariantRaw)}`
          : ""
      }${singleColorRaw ? `&color=${encodeURIComponent(singleColorRaw)}` : ""}`
    : "/checkout";

  // COMPRA SÓ COM CADASTRO COMPLETO + ENDEREÇO SALVO: nome, e-mail,
  // CPF e contato vêm da CONTA (nunca do formulário) e o endereço é
  // carregado do cadastro do próprio cliente — o formulário só
  // informa QUAL endereço salvo usar.
  const session = await getValidCustomerSession();
  if (!session) redirect("/minha-conta");
  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
  });
  if (
    !customer ||
    !customer.cpfEnc ||
    !customer.cpfHmac ||
    !customer.phone ||
    !customer.secretAnswerHash
  ) {
    redirect("/minha-conta");
  }
  const addressId = Number(formData.get("addressId") || 0);
  const address = await db.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });
  if (!address) {
    redirect(`${back}&erro=endereco`);
  }
  const name = customer.name;
  const email = customer.email;
  const phone = address.phone || customer.phone;
  const taxId = (decryptCpf(customer.cpfEnc) || "").replace(/\D/g, "");
  if (taxId.length !== 11) {
    redirect(`${back}&erro=dados`);
  }
  const zip = address.zip;
  const street = address.street;
  const number = address.number;
  const extra = address.extra;
  const district = address.district;
  const city = address.city;
  const state = address.state;

  // Dados do cartão (validados antes de criar qualquer pedido).
  let card: {
    number: string;
    expMonth: string;
    expYear: string;
    securityCode: string;
    holderName: string;
    installments: number;
  } | null = null;
  if (payMethod === "CREDIT_CARD") {
    const num = String(formData.get("cardNumber") || "").replace(/\D/g, "");
    const expMonth = String(formData.get("cardExpMonth") || "").replace(/\D/g, "");
    const expYear = String(formData.get("cardExpYear") || "").replace(/\D/g, "");
    const cvv = String(formData.get("cardCvv") || "").replace(/\D/g, "");
    const holder = String(formData.get("cardHolder") || "").trim();
    const installments = Math.min(
      12,
      Math.max(1, Number(formData.get("installments") || 1)),
    );
    const monthOk = Number(expMonth) >= 1 && Number(expMonth) <= 12;
    const yearOk = expYear.length === 2 || expYear.length === 4;
    if (num.length < 13 || num.length > 19 || !monthOk || !yearOk || cvv.length < 3 || cvv.length > 4 || !holder) {
      redirect(`${back}&erro=cartao`);
    }
    card = {
      number: num,
      expMonth,
      expYear,
      securityCode: cvv,
      holderName: holder,
      installments,
    };
  }

  // Linhas do pedido: produto único (fluxo antigo) ou carrinho.
  let lines: Line[] = [];
  if (singleId) {
    const product = await db.marketplaceProduct.findUnique({
      where: { id: singleId },
    });
    if (!product || product.status !== "ACTIVE") {
      redirect("/loja?erro=indisponivel");
    }
    // Produto com tamanhos: a variante da compra direta precisa ser
    // uma das cadastradas (senão o pedido sairia sem tamanho definido).
    const sizes = parseVariants(product!.variants);
    let variant: string | undefined;
    if (sizes.length > 0) {
      if (!singleVariantRaw || !sizes.includes(singleVariantRaw)) {
        redirect(`${back}&erro=tamanho`);
      }
      variant = singleVariantRaw;
    }
    // Produto com cores: a cor da compra direta precisa ser uma das
    // cadastradas (senão o pedido sairia sem cor definida).
    const colorOptions = parseColors(product!.colors);
    let color: string | undefined;
    if (colorOptions.length > 0) {
      if (!singleColorRaw || !colorOptions.includes(singleColorRaw)) {
        redirect(`${back}&erro=cor`);
      }
      color = singleColorRaw;
    }
    lines = [
      {
        product: product!,
        qty: singleQty,
        ...(variant ? { variant } : {}),
        ...(color ? { color } : {}),
      },
    ];
  } else {
    const cart = readCart();
    if (cart.length === 0) redirect("/loja");
    const products = await db.marketplaceProduct.findMany({
      where: { id: { in: cart.map((i) => i.productId) } },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    for (const item of cart) {
      const product = byId.get(item.productId);
      if (!product || product.status !== "ACTIVE") {
        redirect("/carrinho?erro=indisponivel");
      }
      // Produto com tamanhos: a variante do carrinho precisa ser uma
      // das cadastradas (senão o pedido sairia sem tamanho definido).
      const sizes = parseVariants(product!.variants);
      let variant: string | undefined;
      if (sizes.length > 0) {
        if (!item.variant || !sizes.includes(item.variant)) {
          redirect("/carrinho?erro=tamanho");
        }
        variant = item.variant;
      }
      // Produto com cores: a cor do carrinho precisa ser uma das
      // cadastradas (senão o pedido sairia sem cor definida).
      const colorOptions = parseColors(product!.colors);
      let color: string | undefined;
      if (colorOptions.length > 0) {
        if (!item.color || !colorOptions.includes(item.color)) {
          redirect("/carrinho?erro=cor");
        }
        color = item.color;
      }
      lines.push({
        product: product!,
        qty: item.qty,
        ...(variant ? { variant } : {}),
        ...(color ? { color } : {}),
      });
    }
  }
  for (const line of lines) {
    if (line.product.stock != null && line.product.stock < line.qty) {
      redirect(`${back}&erro=estoque`);
    }
  }

  const subtotal = lines.reduce(
    (acc, l) => acc + l.product.salePriceCents * l.qty,
    0,
  );
  const freight = lines.reduce(
    (acc, l) => acc + l.product.shippingCents * l.qty,
    0,
  );
  let discount = 0;
  let coupon = null as null | { id: number; code: string };
  if (couponCode) {
    const found = await db.coupon.findUnique({ where: { code: couponCode } });
    if (
      found &&
      found.active &&
      (!found.expiresAt || found.expiresAt >= new Date()) &&
      (found.maxUses == null || found.usedCount < found.maxUses) &&
      (!found.minSubtotalCents || subtotal >= found.minSubtotalCents)
    ) {
      let firstOrderOk = true;
      if (found.firstOrderOnly) {
        const previousPaid = await db.order.count({
          where: {
            customerId: customer.id,
            status: {
              in: [
                "PAID",
                "SUPPLIER_PENDING",
                "SUPPLIER_ORDERED",
                "SHIPPED",
                "DELIVERED",
              ],
            },
          },
        });
        firstOrderOk = previousPaid === 0;
      }
      // Regra do Igor (2026-12-14): cupom de primeira compra só pode ser
      // USADO uma vez por CPF. A checagem é pelo cpfHmac do cliente (e não
      // só pela conta): se este CPF já tem pedido PAGO com este cupom,
      // não usa de novo — mesmo que o pedido antigo tenha saído da conta
      // atual ou o status da conta tenha mudado.
      let cpfOnceOk = true;
      if (found.firstOrderOnly && customer.cpfHmac) {
        const usedByCpf = await db.order.count({
          where: {
            couponCode: found.code,
            status: {
              in: [
                "PAID",
                "SUPPLIER_PENDING",
                "SUPPLIER_ORDERED",
                "SHIPPED",
                "DELIVERED",
              ],
            },
            customer: { cpfHmac: customer.cpfHmac },
          },
        });
        cpfOnceOk = usedByCpf === 0;
      }
      if (firstOrderOk && cpfOnceOk) {
        discount =
          found.type === "PERCENT"
            ? Math.floor((subtotal * found.value) / 100)
            : Math.min(found.value, subtotal);
        coupon = { id: found.id, code: found.code };
      } else {
        redirect(`${back}&erro=cupom`);
      }
    } else {
      redirect(`${back}&erro=cupom`);
    }
  }
  // Desconto do Pix (5% sobre os produtos, depois do cupom; frete fora).
  const pixDiscount =
    payMethod === "PIX" ? pixDiscountCents(subtotal - discount) : 0;
  const total = subtotal - discount - pixDiscount + freight;

  const code = orderCode();
  const first = lines[0].product;

  const order = await db.order.create({
    data: {
      code,
      customerId: customer.id,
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
      supplierId: first.supplierId,
      subtotalCents: subtotal,
      shippingCents: freight,
      discountCents: discount + pixDiscount,
      couponCode: coupon?.code ?? null,
      totalCents: total,
      status: "PENDING_PAYMENT",
      items: {
        create: lines.map((l) => ({
          productId: l.product.id,
          title: l.product.title,
          variantLabel: l.variant ?? null,
          colorLabel: l.color ?? null,
          quantity: l.qty,
          unitCostCents: l.product.costCents,
          unitShippingCents: l.product.shippingCents,
          unitPriceCents: l.product.salePriceCents,
        })),
      },
      payments: {
        create: {
          provider:
            payMethod === "NUPAY"
              ? "NUPAY"
              : payMethod === "CRYPTO"
                ? "NOWPAYMENTS"
                : payMethod === "MERCADOPAGO"
                  ? "MERCADOPAGO"
                  : "PAGBANK",
          referenceId: code,
          method: payMethod,
          status: "PENDING",
          grossCents: total,
        },
      },
    },
    include: { payments: true },
  });

  // Reserva de estoque e uso do cupom.
  for (const line of lines) {
    if (line.product.stock != null) {
      await db.marketplaceProduct.update({
        where: { id: line.product.id },
        data: { stock: line.product.stock - line.qty },
      });
    }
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

  const apiItems = [
    ...lines.map((l) => ({
      name: l.product.title,
      quantity: l.qty,
      unitAmountCents: l.product.salePriceCents,
    })),
    ...(freight > 0
      ? [{ name: "Frete", quantity: 1, unitAmountCents: freight }]
      : []),
  ];

  let nupayRedirectUrl: string | undefined;
  let cryptoRedirectUrl: string | undefined;
  let mercadopagoRedirectUrl: string | undefined;
  try {
    if (payMethod === "MERCADOPAGO") {
      const preference = await createMercadopagoPreference({
        reference: code,
        items: apiItems.map((i) => ({
          title: i.name,
          quantity: i.quantity,
          unitPriceCents: i.unitAmountCents,
        })),
        payerName: name,
        payerEmail: email,
        notificationUrl: `${base}api/payment/mercadopago`,
        backUrl: `${base}checkout/sucesso?pedido=${code}`,
      });
      await db.payment.update({
        where: { id: order.payments[0].id },
        data: {
          providerOrderId: preference.id,
          redirectUrl: preference.initPoint,
        },
      });
      await db.integrationLog.create({
        data: {
          supplierId: first.supplierId,
          scope: "payment",
          level: "INFO",
          message: `Pedido ${code} criado (${lines.length} item(ns)); preferência Mercado Pago (Checkout Pro) criada, aguardando pagamento.`,
        },
      });
      mercadopagoRedirectUrl = preference.initPoint;
    } else if (payMethod === "CRYPTO") {
      const invoice = await createNowpaymentsInvoice({
        reference: code,
        amountCents: total,
        ipnCallbackUrl: `${base}api/payment/nowpayments`,
        successUrl: `${base}checkout/sucesso?pedido=${code}`,
        cancelUrl: `${base}checkout/sucesso?pedido=${code}`,
      });
      await db.payment.update({
        where: { id: order.payments[0].id },
        data: {
          providerOrderId: invoice.id,
          redirectUrl: invoice.invoiceUrl,
          // A invoice da NOWPayments aceita pagamento por até 7 dias.
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });
      await db.integrationLog.create({
        data: {
          supplierId: first.supplierId,
          scope: "payment",
          level: "INFO",
          message: `Pedido ${code} criado (${lines.length} item(ns)); invoice NOWPayments criada, aguardando pagamento em cripto.`,
        },
      });
      cryptoRedirectUrl = invoice.invoiceUrl;
    } else if (payMethod === "NUPAY") {
      const callbackToken = (
        process.env.NUPAY_CALLBACK_TOKEN || token
      ).trim();
      const session = await createNupaySession({
        reference: code,
        amountCents: total,
        returnUrl: `${base}checkout/nupay/retorno`,
        callbackUrl:
          `${base}api/payment/nupay` +
          (callbackToken
            ? `?auth=${encodeURIComponent(callbackToken)}`
            : ""),
        shopperCpf: taxId,
      });
      await db.payment.update({
        where: { id: order.payments[0].id },
        data: {
          providerOrderId: session.id,
          redirectUrl: session.redirectUrl ?? null,
          expiresAt: session.expiresAt ? new Date(session.expiresAt) : null,
        },
      });
      await db.integrationLog.create({
        data: {
          supplierId: first.supplierId,
          scope: "payment",
          level: "INFO",
          message: `Pedido ${code} criado (${lines.length} item(ns)); sessão NuPay criada (${nupayEnv()}), aguardando aprovação no app do Nubank.`,
        },
      });
      nupayRedirectUrl = session.redirectUrl;
    } else if (payMethod === "PIX") {
      const remote = await createPagbankPixOrder({
        referenceId: code,
        customerName: name,
        customerEmail: email,
        customerTaxId: taxId,
        items: apiItems,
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
          supplierId: first.supplierId,
          scope: "payment",
          level: "INFO",
          message: `Pedido ${code} criado (${lines.length} item(ns)); Pix gerado no PagBank (${pagbankEnv()})${pixDiscount > 0 ? ` com 5% de desconto no Pix (-R$ ${(pixDiscount / 100).toFixed(2).replace(".", ",")})` : ""}.`,
        },
      });
    } else {
      const remote = await createPagbankCardOrder({
        referenceId: code,
        customerName: name,
        customerEmail: email,
        customerTaxId: taxId,
        items: apiItems,
        totalCents: total,
        notificationUrl,
        installments: card!.installments,
        card: {
          number: card!.number,
          expMonth: card!.expMonth,
          expYear: card!.expYear,
          securityCode: card!.securityCode,
          holderName: card!.holderName,
        },
      });
      await db.payment.update({
        where: { id: order.payments[0].id },
        data: { providerOrderId: remote.id },
      });
      await db.integrationLog.create({
        data: {
          supplierId: first.supplierId,
          scope: "payment",
          level: "INFO",
          message: `Pedido ${code} criado (${lines.length} item(ns)); cartão ${remote.cardBrand || ""} final ${remote.cardLastDigits || "????"} — status inicial ${remote.chargeStatus || "?"} (${pagbankEnv()}).`,
        },
      });
      // Cartão confirma (ou recusa) na hora: sincroniza para baixar o
      // estoque/cupom em caso de recusa ou lançar o financeiro se pago.
      await syncOrderPayment(order.id).catch(() => undefined);
      const settled = await db.order.findUnique({
        where: { id: order.id },
        select: { status: true },
      });
      if (settled?.status === "CANCELLED") {
        // Recusado: o sync já cancelou o pedido e devolveu estoque/cupom.
        redirect(`${back}&erro=cartao`);
      }
    }
  } catch (error) {
    // Registra o motivo real (visível em Sincronização) e desfaz a reserva
    // para não deixar pedido órfão sem pagamento.
    await db.integrationLog
      .create({
        data: {
          supplierId: first.supplierId,
          scope: "payment",
          level: "ERROR",
          message: `Falha ao processar o pagamento do pedido ${code} via ${payMethod} (${pagbankEnv()}): ${
            error instanceof Error ? error.message : "erro desconhecido"
          } | url: ${notificationUrl.replace(token, "***")} | tokenLen: ${token.length}`,
        },
      })
      .catch(() => undefined);
    await restoreStockAndCoupon(order.id).catch(() => undefined);
    await db.payment.delete({ where: { id: order.payments[0].id } });
    await db.orderItem.deleteMany({ where: { orderId: order.id } });
    await db.order.delete({ where: { id: order.id } });
    redirect(
      `${back}&erro=${
        payMethod === "CREDIT_CARD"
          ? "cartao"
          : payMethod === "NUPAY"
            ? "nupay"
            : payMethod === "CRYPTO"
              ? "cripto"
              : payMethod === "MERCADOPAGO"
                ? "mercadopago"
                : "pagbank"
      }`,
    );
  }

  if (!singleId) writeCart([]);
  if (nupayRedirectUrl) redirect(nupayRedirectUrl);
  if (cryptoRedirectUrl) redirect(cryptoRedirectUrl);
  if (mercadopagoRedirectUrl) redirect(mercadopagoRedirectUrl);
  redirect(`/checkout/sucesso?pedido=${code}`);
}
