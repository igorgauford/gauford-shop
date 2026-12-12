import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Cliente NOWPayments — pagamentos em criptomoedas para o marketplace,
 * conforme a documentação oficial da API:
 * https://documenter.getpostman.com/view/7907941/2s93JusNJt
 *
 * Fluxo (invoice hospedada):
 *  1. POST /v1/invoice — cria a cobrança com o preço em BRL
 *     (price_currency "brl", aceito oficialmente) e devolve `id` +
 *     `invoice_url`, a página hospedada da NOWPayments.
 *  2. O comprador abre a invoice_url, escolhe a moeda (BTC, USDT, USDC
 *     etc. — sem pay_currency fixo, a escolha é dele) e paga a partir da
 *     carteira/exchange dele.
 *  3. A NOWPayments avisa cada mudança de status por IPN (POST assinado
 *     com HMAC-SHA512 sobre o JSON de chaves ordenadas, usando a IPN
 *     Secret) em `ipn_callback_url`.
 *  4. GET /v1/payment/{payment_id} — ÚNICA fonte do status real de um
 *     pagamento; só `finished` é final ("Only act on finished", diz o
 *     guia oficial de integração).
 *
 * Credenciais SOMENTE no servidor: NOWPAYMENTS_API_KEY (cabeçalho
 * x-api-key) e NOWPAYMENTS_IPN_SECRET (assinatura do IPN). Sem a chave de
 * API, `nowpaymentsEnabled()` é false e a opção NÃO aparece no checkout
 * nem é aceita pela action — a integração fica dormente.
 */

const API_BASE = "https://api.nowpayments.io/v1";

function apiKey(): string {
  return (process.env.NOWPAYMENTS_API_KEY || "").trim();
}

function ipnSecret(): string {
  return (process.env.NOWPAYMENTS_IPN_SECRET || "").trim();
}

/** A opção Cripto só existe quando a chave de API está configurada. */
export function nowpaymentsEnabled(): boolean {
  return apiKey().length > 0;
}

export class NowpaymentsError extends Error {
  httpStatus: number;
  constructor(httpStatus: number, message: string) {
    super(message);
    this.name = "NowpaymentsError";
    this.httpStatus = httpStatus;
  }
}

async function npFetch<T>(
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
        "x-api-key": apiKey(),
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
      throw new NowpaymentsError(res.status, msg || `HTTP ${res.status}`);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export type NowpaymentsInvoice = {
  id: string;
  invoiceUrl: string;
};

/**
 * Cria a invoice hospedada. O preço vai em reais (BRL) e a NOWPayments
 * converte para a criptomoeda que o comprador escolher na página dela.
 * Sem taxa fixa (is_fixed_rate fica de fora: a taxa travada de 10 min do
 * modo fixed não combina com invoice) e sem repassar a taxa ao comprador.
 */
export async function createNowpaymentsInvoice(input: {
  reference: string;
  amountCents: number;
  ipnCallbackUrl: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<NowpaymentsInvoice> {
  const data = await npFetch<{ id: string | number; invoice_url: string }>(
    "/invoice",
    {
      method: "POST",
      body: JSON.stringify({
        price_amount: Math.round(input.amountCents) / 100,
        price_currency: "brl",
        order_id: input.reference,
        order_description: `Pedido ${input.reference} — Gauford Shop`,
        ipn_callback_url: input.ipnCallbackUrl,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      }),
    },
  );
  if (!data?.id || !data?.invoice_url) {
    throw new NowpaymentsError(502, "Resposta da NOWPayments sem invoice.");
  }
  return { id: String(data.id), invoiceUrl: data.invoice_url };
}

export type NowpaymentsPaymentStatus =
  | "waiting"
  | "confirming"
  | "confirmed"
  | "sending"
  | "partially_paid"
  | "finished"
  | "failed"
  | "refunded"
  | "expired"
  | string;

export type NowpaymentsPayment = {
  payment_id: number | string;
  invoice_id?: number | string | null;
  payment_status: NowpaymentsPaymentStatus;
  pay_currency?: string;
  pay_amount?: number;
  actually_paid?: number;
  price_amount?: number;
  price_currency?: string;
  order_id?: string | null;
};

/** Consulta o status REAL de um pagamento (nunca confiar no corpo do IPN). */
export async function getNowpaymentsPayment(
  paymentId: string,
): Promise<NowpaymentsPayment> {
  return npFetch<NowpaymentsPayment>(
    `/payment/${encodeURIComponent(paymentId)}`,
    { method: "GET" },
  );
}

/** Ordena as chaves do objeto recursivamente, como manda a doc do IPN. */
function sortObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObject);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortObject((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

/**
 * Valida a assinatura do IPN: HMAC-SHA512 (hex) do JSON com as chaves
 * ordenadas, calculado com a IPN Secret. Sem IPN Secret configurada,
 * nenhuma notificação é aceita (fail-closed).
 */
export function verifyNowpaymentsIpn(
  body: unknown,
  signature: string | null,
): boolean {
  const secret = ipnSecret();
  if (!secret || !signature) return false;
  const payload = JSON.stringify(sortObject(body));
  const expected = createHmac("sha512", secret.trim())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  return (
    a.length === b.length &&
    timingSafeEqual(new Uint8Array(a), new Uint8Array(b))
  );
}
