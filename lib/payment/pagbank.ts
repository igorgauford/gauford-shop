/**
 * Cliente PagBank (Orders API) para os pedidos do marketplace.
 *
 * Ambiente controlado por PAGBANK_ENV: "production" usa a API e o token de
 * produção; qualquer outro valor usa o SANDBOX (padrão seguro). A
 * integração de Coins (lib/payment/pagseguro) NÃO é tocada por este módulo.
 */

export type PagbankEnv = "sandbox" | "production";

export function pagbankEnv(): PagbankEnv {
  return process.env.PAGBANK_ENV === "production" ? "production" : "sandbox";
}

function baseUrl(): string {
  return pagbankEnv() === "production"
    ? "https://api.pagseguro.com"
    : "https://sandbox.api.pagseguro.com";
}

function token(): string {
  return pagbankEnv() === "production"
    ? process.env.PAGSEGURO_TOKEN || ""
    : process.env.PAGSEGURO_SANDBOX_TOKEN || "";
}

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    const msg =
      (body as { error_messages?: { description?: string }[] })?.error_messages
        ?.map((e) => e.description)
        .filter(Boolean)
        .join("; ") || `PagBank respondeu ${res.status}`;
    throw new Error(msg);
  }
  return body as Record<string, never>;
}

export interface PagbankCharge {
  id: string;
  status: string;
  paidAt?: string;
  amountValue?: number;
  amountPaid?: number;
  amountRefunded?: number;
  feeCents?: number | null;
  method?: string;
}

export interface PagbankOrder {
  id: string;
  referenceId?: string;
  charges: PagbankCharge[];
  qrText?: string;
  qrImageUrl?: string;
  qrExpiresAt?: string;
}

function parseOrder(body: Record<string, never>): PagbankOrder {
  const b = body as unknown as {
    id: string;
    reference_id?: string;
    charges?: {
      id: string;
      status: string;
      paid_at?: string;
      payment_method?: { type?: string };
      amount?: {
        value?: number;
        summary?: { total?: number; paid?: number; refunded?: number };
        fees?: { value?: number }[] | { amount?: number }[];
      };
    }[];
    qr_codes?: {
      text?: string;
      expiration_date?: string;
      links?: { rel?: string; href?: string }[];
    }[];
  };
  const qr = b.qr_codes?.[0];
  return {
    id: b.id,
    referenceId: b.reference_id,
    charges: (b.charges || []).map((c) => {
      const fees = c.amount?.fees as { value?: number; amount?: number }[] | undefined;
      const fee =
        fees && fees.length > 0
          ? fees.reduce((acc, f) => acc + (f.value ?? f.amount ?? 0), 0)
          : null;
      return {
        id: c.id,
        status: c.status,
        paidAt: c.paid_at,
        amountValue: c.amount?.value,
        amountPaid: c.amount?.summary?.paid,
        amountRefunded: c.amount?.summary?.refunded,
        feeCents: fee,
        method: c.payment_method?.type,
      };
    }),
    qrText: qr?.text,
    qrImageUrl:
      qr?.links?.find((l) => l.rel === "QRCODE.PNG")?.href ||
      qr?.links?.find((l) => l.rel === "QRCODE")?.href ||
      qr?.links?.find((l) => l.rel?.startsWith("QRCODE"))?.href,
    qrExpiresAt: qr?.expiration_date,
  };
}

export async function createPagbankPixOrder(input: {
  referenceId: string;
  customerName: string;
  customerEmail: string;
  customerTaxId: string;
  items: { name: string; quantity: number; unitAmountCents: number }[];
  totalCents: number;
  notificationUrl: string;
}): Promise<PagbankOrder> {
  const body = await call("/orders", {
    method: "POST",
    body: JSON.stringify({
      reference_id: input.referenceId,
      customer: {
        name: input.customerName,
        email: input.customerEmail,
        tax_id: input.customerTaxId.replace(/\D/g, ""),
      },
      items: input.items.map((i) => ({
        name: i.name.slice(0, 100),
        quantity: i.quantity,
        unit_amount: i.unitAmountCents,
      })),
      qr_codes: [{ amount: { value: input.totalCents } }],
      notification_urls: [input.notificationUrl],
    }),
  });
  return parseOrder(body);
}

export async function getPagbankOrder(providerOrderId: string): Promise<PagbankOrder> {
  const body = await call(`/orders/${providerOrderId}`, { method: "GET" });
  return parseOrder(body);
}

/** Reembolso (cancelamento de cobrança) total ou parcial. */
export async function refundPagbankCharge(
  providerChargeId: string,
  amountCents: number,
): Promise<{ status: string }> {
  const body = (await call(`/charges/${providerChargeId}/cancel`, {
    method: "POST",
    body: JSON.stringify({ amount: { value: amountCents } }),
  })) as unknown as { status?: string };
  return { status: body.status || "UNKNOWN" };
}

export interface PagbankCardResult extends PagbankOrder {
  chargeStatus?: string;
  cardBrand?: string;
  cardLastDigits?: string;
}

/**
 * Pedido com cobrança em cartão de crédito (Orders API, captura imediata).
 * Os dados do cartão vão direto desta chamada ao PagBank; a loja não os
 * armazena (guardamos só marca e final, quando a API devolve).
 */
export async function createPagbankCardOrder(input: {
  referenceId: string;
  customerName: string;
  customerEmail: string;
  customerTaxId: string;
  items: { name: string; quantity: number; unitAmountCents: number }[];
  totalCents: number;
  notificationUrl: string;
  installments: number;
  card: {
    number: string;
    expMonth: string;
    expYear: string;
    securityCode: string;
    holderName: string;
  };
}): Promise<PagbankCardResult> {
  const taxId = input.customerTaxId.replace(/\D/g, "");
  const body = await call("/orders", {
    method: "POST",
    body: JSON.stringify({
      reference_id: input.referenceId,
      customer: {
        name: input.customerName,
        email: input.customerEmail,
        tax_id: taxId,
      },
      items: input.items.map((i) => ({
        name: i.name.slice(0, 100),
        quantity: i.quantity,
        unit_amount: i.unitAmountCents,
      })),
      charges: [
        {
          reference_id: input.referenceId,
          description: `Pedido ${input.referenceId} — Gauford Shop`,
          amount: { value: input.totalCents, currency: "BRL" },
          payment_method: {
            type: "CREDIT_CARD",
            installments: input.installments,
            capture: true,
            card: {
              number: input.card.number.replace(/\D/g, ""),
              exp_month: input.card.expMonth.padStart(2, "0"),
              exp_year:
                input.card.expYear.length === 2
                  ? `20${input.card.expYear}`
                  : input.card.expYear,
              security_code: input.card.securityCode.replace(/\D/g, ""),
              holder: { name: input.card.holderName, tax_id: taxId },
            },
          },
        },
      ],
      notification_urls: [input.notificationUrl],
    }),
  });
  const parsed = parseOrder(body);
  const raw = body as unknown as {
    charges?: {
      status?: string;
      payment_method?: { card?: { brand?: string; last_digits?: string } };
    }[];
  };
  const charge = raw.charges?.[0];
  return {
    ...parsed,
    chargeStatus: charge?.status,
    cardBrand: charge?.payment_method?.card?.brand,
    cardLastDigits: charge?.payment_method?.card?.last_digits,
  };
}
