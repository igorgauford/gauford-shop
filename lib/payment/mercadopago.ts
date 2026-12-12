/**
 * Cliente Mercado Pago — Checkout Pro para o marketplace, conforme a
 * documentação oficial (developers.mercadopago.com / Checkout Pro):
 *
 *  1. POST /checkout/preferences — cria a preferência com os itens em
 *     BRL, `external_reference` = código do pedido e devolve `id` +
 *     `init_point`, a página hospedada do Mercado Pago.
 *  2. O comprador abre o init_point e paga com Pix, cartão ou boleto
 *     no ambiente do Mercado Pago (saldo em conta também vale).
 *  3. O Mercado Pago avisa cada mudança por webhook (notification_url)
 *     e o status REAL é sempre reconsultado: GET /v1/payments/{id} ou
 *     GET /v1/payments/search?external_reference=... — o corpo do
 *     webhook nunca é confiado, como nos demais gateways da loja.
 *
 * Credencial SOMENTE no servidor: MERCADOPAGO_ACCESS_TOKEN (cabeçalho
 * Authorization: Bearer). A MERCADOPAGO_PUBLIC_KEY fica reservada para
 * integrações futuras no navegador (Checkout Bricks) — o Checkout Pro
 * não precisa dela. Sem o Access Token, `mercadopagoEnabled()` é false
 * e a opção NÃO aparece no checkout nem é aceita pela action — a
 * integração fica dormente.
 */

const API_BASE = "https://api.mercadopago.com";

function accessToken(): string {
  return (process.env.MERCADOPAGO_ACCESS_TOKEN || "").trim();
}

/** A opção Mercado Pago só existe quando o Access Token está configurado. */
export function mercadopagoEnabled(): boolean {
  return accessToken().length > 0;
}

export class MercadopagoError extends Error {
  httpStatus: number;
  constructor(httpStatus: number, message: string) {
    super(message);
    this.name = "MercadopagoError";
    this.httpStatus = httpStatus;
  }
}

async function mpFetch<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 15000, ...rest } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${accessToken()}`,
        "Content-Type": "application/json",
        ...(rest.headers || {}),
      },
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const msg =
        data && typeof data === "object" && "message" in data
          ? String((data as { message: unknown }).message)
          : text.slice(0, 200);
      throw new MercadopagoError(res.status, msg || `HTTP ${res.status}`);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export type MercadopagoPreference = {
  id: string;
  initPoint: string;
};

/**
 * Cria a preferência do Checkout Pro. Os itens vão em reais (unit_price
 * decimal) e o total da preferência é a soma deles — por isso o frete
 * entra como item próprio quando existe, igual ao fluxo do PagBank.
 */
export async function createMercadopagoPreference(input: {
  reference: string;
  items: { title: string; quantity: number; unitPriceCents: number }[];
  payerName: string;
  payerEmail: string;
  notificationUrl: string;
  backUrl: string;
}): Promise<MercadopagoPreference> {
  const data = await mpFetch<{ id: string; init_point: string }>(
    "/checkout/preferences",
    {
      method: "POST",
      headers: { "X-Idempotency-Key": input.reference },
      body: JSON.stringify({
        items: input.items.map((i) => ({
          title: i.title.slice(0, 250),
          quantity: i.quantity,
          unit_price: Math.round(i.unitPriceCents) / 100,
          currency_id: "BRL",
        })),
        payer: { name: input.payerName, email: input.payerEmail },
        external_reference: input.reference,
        back_urls: {
          success: input.backUrl,
          pending: input.backUrl,
          failure: input.backUrl,
        },
        auto_return: "approved",
        notification_url: input.notificationUrl,
        statement_descriptor: "GAUFORD",
      }),
    },
  );
  if (!data?.id || !data?.init_point) {
    throw new MercadopagoError(502, "Resposta do Mercado Pago sem init_point.");
  }
  return { id: String(data.id), initPoint: data.init_point };
}

export type MercadopagoPayment = {
  id: number | string;
  status: string;
  status_detail?: string;
  external_reference?: string | null;
  transaction_amount?: number;
  transaction_details?: { net_received_amount?: number };
  fee_details?: { type: string; amount: number }[];
  date_approved?: string | null;
};

/** Consulta o status REAL de um pagamento (nunca confiar no webhook). */
export async function getMercadopagoPayment(
  paymentId: string,
): Promise<MercadopagoPayment> {
  return mpFetch<MercadopagoPayment>(
    `/v1/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET" },
  );
}

/**
 * Lista os pagamentos de um pedido pelo external_reference (o código
 * GF-...), do mais recente para o mais antigo. É assim que a
 * sincronização descobre o pagamento criado a partir da preferência —
 * preferência e pagamento são objetos diferentes no Mercado Pago.
 */
export async function searchMercadopagoPaymentsByReference(
  reference: string,
): Promise<MercadopagoPayment[]> {
  const data = await mpFetch<{ results?: MercadopagoPayment[] }>(
    `/v1/payments/search?external_reference=${encodeURIComponent(reference)}&sort=date_created&criteria=desc`,
    { method: "GET" },
  );
  return Array.isArray(data?.results) ? data.results : [];
}

/** Taxa do Mercado Pago em centavos, quando o pagamento foi aprovado. */
export function mercadopagoFeeCents(payment: MercadopagoPayment): number | null {
  const total = payment.transaction_amount;
  const net = payment.transaction_details?.net_received_amount;
  if (typeof total === "number" && typeof net === "number" && total >= net) {
    return Math.round((total - net) * 100);
  }
  if (Array.isArray(payment.fee_details) && payment.fee_details.length > 0) {
    const sum = payment.fee_details.reduce(
      (acc, f) => acc + (typeof f.amount === "number" ? f.amount : 0),
      0,
    );
    if (sum > 0) return Math.round(sum * 100);
  }
  return null;
}
