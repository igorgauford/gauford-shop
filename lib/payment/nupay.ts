/**
 * Cliente NuPay for Business (Nubank) — fluxo de SESSÃO de pagamento (2FA
 * com sessão), conforme a documentação oficial:
 * https://docs.nupaybusiness.com.br/checkout/docs/openapi/index.html
 *
 * Fluxo:
 *  1. POST /v1/checkouts/sessions — cria a sessão (status `pending`) e
 *     devolve a `redirectUrl` do app do Nubank.
 *  2. O comprador aprova (ou cancela/expira) no app e volta à `returnUrl`
 *     com `sessionId` (+ `approvalCode` se aprovou).
 *  3. GET /v1/checkouts/sessions/{id} — ÚNICA fonte do status real; quando
 *     `approved`, traz `approvalCode` (uso único) e `selectedPaymentOption`.
 *  4. POST /v1/checkouts/payments (authorizationType `payment_session`) —
 *     cria o pagamento a partir da sessão aprovada.
 *  5. GET /v1/checkouts/payments/{pspReferenceId}/status — status real do
 *     pagamento (WAITING_PAYMENT_METHOD, AUTHORIZED, COMPLETED, CANCELLED,
 *     ERROR) e a lista de estornos.
 *
 * Ambiente: NUPAY_ENV="production" usa https://api.spinpay.com.br; qualquer
 * outro valor usa o SANDBOX https://sandbox-api.spinpay.com.br (padrão
 * seguro). Credenciais SOMENTE no servidor: NUPAY_MERCHANT_KEY e
 * NUPAY_MERCHANT_TOKEN (cabeçalhos X-Merchant-Key / X-Merchant-Token).
 * Sem credenciais, `nupayEnabled()` é false e a opção NÃO aparece no
 * checkout nem é aceita pela action — a integração fica dormente.
 */

export type NupayEnv = "sandbox" | "production";

export function nupayEnv(): NupayEnv {
  return process.env.NUPAY_ENV === "production" ? "production" : "sandbox";
}

function baseUrl(): string {
  return nupayEnv() === "production"
    ? "https://api.spinpay.com.br"
    : "https://sandbox-api.spinpay.com.br";
}

function merchantKey(): string {
  return (process.env.NUPAY_MERCHANT_KEY || "").trim();
}

function merchantToken(): string {
  return (process.env.NUPAY_MERCHANT_TOKEN || "").trim();
}

/** A opção NuPay só existe quando há credenciais configuradas no servidor. */
export function nupayEnabled(): boolean {
  return merchantKey().length > 0 && merchantToken().length > 0;
}

export class NupayError extends Error {
  httpStatus: number;
  /** Código de erro da API, quando ela devolve um. */
  apiCode?: string;
  constructor(httpStatus: number, message: string, apiCode?: string) {
    super(message);
    this.name = "NupayError";
    this.httpStatus = httpStatus;
    this.apiCode = apiCode;
  }
}

async function call(
  path: string,
  init?: RequestInit,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      "X-Merchant-Key": merchantKey(),
      "X-Merchant-Token": merchantToken(),
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    const errObj = (body.error ?? body) as Record<string, unknown>;
    const message =
      (typeof errObj?.message === "string" && errObj.message) ||
      (typeof errObj?.error_description === "string" &&
        errObj.error_description) ||
      (typeof body.message === "string" && body.message) ||
      `NuPay respondeu ${res.status}`;
    const apiCode =
      (typeof errObj?.code === "string" && errObj.code) ||
      (typeof errObj?.error === "string" && errObj.error) ||
      undefined;
    throw new NupayError(res.status, message, apiCode);
  }
  return body;
}

/** Centavos (inteiro) -> valor decimal em reais aceito pela API. */
function toAmountValue(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

/** Valor decimal em reais -> centavos (inteiro). */
function toCents(value: number | undefined | null): number | null {
  if (value == null || Number.isNaN(value)) return null;
  return Math.round(value * 100);
}

/* ------------------------------- Sessões ------------------------------- */

export interface NupaySession {
  id: string;
  reference: string;
  status: "pending" | "approved" | "completed" | "canceled" | "expired";
  redirectUrl?: string;
  expiresAt?: string;
  approvalCode?: string;
  selectedPaymentOption?: {
    type: string;
    installment: number;
    totalAmountCents: number | null;
  };
}

function parseSession(body: Record<string, unknown>): NupaySession {
  const spo = body.selectedPaymentOption as
    | {
        type?: string;
        installment?: number;
        totalAmount?: { value?: number; currency?: string };
      }
    | undefined;
  return {
    id: String(body.id || ""),
    reference: String(body.reference || ""),
    status: String(body.status || "pending") as NupaySession["status"],
    redirectUrl:
      typeof body.redirectUrl === "string" ? body.redirectUrl : undefined,
    expiresAt:
      typeof body.expiresAt === "string" ? body.expiresAt : undefined,
    approvalCode:
      typeof body.approvalCode === "string" ? body.approvalCode : undefined,
    selectedPaymentOption: spo
      ? {
          type: String(spo.type || ""),
          installment: Number(spo.installment || 1),
          totalAmountCents: toCents(spo.totalAmount?.value),
        }
      : undefined,
  };
}

/**
 * Cria a sessão de pagamento. `reference` é o código do pedido (único
 * enquanto a sessão estiver ativa — reutilizar um reference ativo devolve
 * 409, e a criação NUNCA deve ser repetida nesses casos).
 * Com o CPF do comprador, a NuPay pré-verifica elegibilidade (412) e
 * saldo/limite (402) já na criação.
 */
export async function createNupaySession(input: {
  reference: string;
  amountCents: number;
  returnUrl: string;
  callbackUrl: string;
  shopperCpf?: string;
  expiresInMinutes?: number;
}): Promise<NupaySession> {
  const body = await call("/v1/checkouts/sessions", {
    method: "POST",
    body: JSON.stringify({
      currency: "BRL",
      reference: input.reference,
      merchant: { displayName: "Gauford Shop" },
      amount: toAmountValue(input.amountCents),
      ...(input.shopperCpf
        ? {
            shopper: {
              identification: {
                type: "CPF",
                value: input.shopperCpf.replace(/\D/g, ""),
              },
            },
          }
        : {}),
      expiresInMinutes: input.expiresInMinutes ?? 30,
      returnUrl: input.returnUrl,
      callbackUrl: input.callbackUrl,
    }),
  });
  return parseSession(body);
}

/** Consulta a sessão — ÚNICA fonte confiável do status e do approvalCode. */
export async function getNupaySession(sessionId: string): Promise<NupaySession> {
  const body = await call(
    `/v1/checkouts/sessions/${encodeURIComponent(sessionId)}`,
    { method: "GET" },
  );
  return parseSession(body);
}

/** Expira uma sessão pendente/aprovada (ex.: lojista cancelou o pedido). */
export async function expireNupaySession(sessionId: string): Promise<void> {
  await call(
    `/v1/checkouts/sessions/${encodeURIComponent(sessionId)}/expire`,
    { method: "POST", body: JSON.stringify({}) },
  );
}

/* ------------------------------ Pagamentos ------------------------------ */

export interface NupayPaymentCreated {
  pspReferenceId: string;
  referenceId: string;
  status: string;
  paymentUrl?: string;
}

/**
 * Cria o pagamento a partir de uma sessão APROVADA. O `approvalCode` é de
 * uso único: se esta chamada já tiver sido feita (e o pspReferenceId
 * salvo), NÃO chame de novo — consulte o status em vez disso.
 * O valor cobrado é o da opção escolhida pelo comprador no app
 * (`selectedPaymentOption.totalAmount`).
 */
export async function createNupayPaymentFromSession(input: {
  merchantOrderReference: string;
  referenceId: string;
  approvalCode: string;
  amountCents: number;
  shopperCpf: string;
  items: { id: string; description: string; valueCents: number; quantity: number }[];
  callbackUrl: string;
}): Promise<NupayPaymentCreated> {
  const body = await call("/v1/checkouts/payments", {
    method: "POST",
    body: JSON.stringify({
      merchantOrderReference: input.merchantOrderReference,
      referenceId: input.referenceId,
      paymentMethod: { type: "nupay", authorizationType: "payment_session" },
      approvalCode: input.approvalCode,
      amount: { value: toAmountValue(input.amountCents), currency: "BRL" },
      shopper: {
        document: input.shopperCpf.replace(/\D/g, ""),
        documentType: "CPF",
      },
      items: input.items.map((i) => ({
        id: i.id,
        description: i.description.slice(0, 100),
        value: toAmountValue(i.valueCents),
        quantity: i.quantity,
      })),
      merchantName: "Gauford Shop",
      callbackUrl: input.callbackUrl,
    }),
  });
  return {
    pspReferenceId: String(body.pspReferenceId || ""),
    referenceId: String(body.referenceId || input.referenceId),
    status: String(body.status || "WAITING_PAYMENT_METHOD"),
    paymentUrl:
      typeof body.paymentUrl === "string" ? body.paymentUrl : undefined,
  };
}

export interface NupayRefundInfo {
  refundId?: string;
  status?: string;
  amountCents: number | null;
}

export interface NupayPaymentStatus {
  pspReferenceId: string;
  referenceId: string;
  status:
    | "WAITING_PAYMENT_METHOD"
    | "AUTHORIZED"
    | "COMPLETED"
    | "CANCELLED"
    | "ERROR"
    | string;
  code?: string;
  amountCents: number | null;
  paymentType?: string;
  installmentNumber?: number;
  refunds: NupayRefundInfo[];
}

/** Consulta o status REAL do pagamento (e os estornos já solicitados). */
export async function getNupayPaymentStatus(
  pspReferenceId: string,
): Promise<NupayPaymentStatus> {
  const body = await call(
    `/v1/checkouts/payments/${encodeURIComponent(pspReferenceId)}/status`,
    { method: "GET" },
  );
  const amount = body.amount as { value?: number } | undefined;
  const rawRefunds = Array.isArray(body.refunds) ? body.refunds : [];
  return {
    pspReferenceId: String(body.pspReferenceId || pspReferenceId),
    referenceId: String(body.referenceId || ""),
    status: String(body.status || ""),
    code: typeof body.code === "string" ? body.code : undefined,
    amountCents: toCents(amount?.value),
    paymentType:
      typeof body.paymentType === "string" ? body.paymentType : undefined,
    installmentNumber:
      typeof body.installmentNumber === "number"
        ? body.installmentNumber
        : undefined,
    refunds: rawRefunds.map((r) => {
      const refund = r as {
        refundId?: string;
        status?: string;
        amount?: { value?: number };
      };
      return {
        refundId: refund.refundId,
        status: refund.status,
        amountCents: toCents(refund.amount?.value),
      };
    }),
  };
}

/** Cancela um pagamento ainda NÃO pago (WAITING_PAYMENT_METHOD). */
export async function cancelNupayPayment(
  pspReferenceId: string,
): Promise<{ status: string }> {
  const body = await call(
    `/v1/checkouts/payments/${encodeURIComponent(pspReferenceId)}/cancel`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return { status: String(body.status || "UNKNOWN") };
}

/** Abre um estorno (total ou parcial) de um pagamento já concluído. */
export async function createNupayRefund(
  pspReferenceId: string,
  input: { transactionRefundId: string; amountCents: number; notes?: string },
): Promise<{ refundId: string; status: string }> {
  const body = await call(
    `/v1/checkouts/payments/${encodeURIComponent(pspReferenceId)}/refunds`,
    {
      method: "POST",
      body: JSON.stringify({
        transactionRefundId: input.transactionRefundId,
        amount: {
          value: toAmountValue(input.amountCents),
          currency: "BRL",
        },
        ...(input.notes ? { notes: input.notes } : {}),
      }),
    },
  );
  return {
    refundId: String(body.refundId || ""),
    status: String(body.status || "REFUNDING"),
  };
}

/** Consulta um estorno específico (REFUNDING -> REFUNDED | ERROR). */
export async function getNupayRefund(
  pspReferenceId: string,
  refundId: string,
): Promise<{ status: string; amountCents: number | null }> {
  const body = await call(
    `/v1/checkouts/payments/${encodeURIComponent(pspReferenceId)}/refunds/${encodeURIComponent(refundId)}`,
    { method: "GET" },
  );
  const amount = body.amount as { value?: number } | undefined;
  return {
    status: String(body.status || ""),
    amountCents: toCents(amount?.value),
  };
}
