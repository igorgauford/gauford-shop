import { db } from "@/lib/db";
import { decryptCpf } from "@/lib/customers/crypto";
import {
  markOrderPaid,
  markOrderRefunded,
  restoreStockAndCoupon,
} from "@/lib/payment/effects";
import {
  createNupayPaymentFromSession,
  getNupayPaymentStatus,
  getNupaySession,
  nupayEnv,
} from "@/lib/payment/nupay";

/**
 * Sincroniza um pedido pago via NuPay consultando a API oficial — nunca o
 * corpo do webhook nem os parâmetros do redirecionamento.
 *
 * Máquina de estados:
 *  - Sem pagamento criado ainda (só há a sessão): consulta a sessão.
 *      approved  -> cria o pagamento UMA vez (approvalCode é de uso único)
 *                   e segue para a consulta do pagamento;
 *      canceled/expired -> pagamento FAILED, pedido CANCELLED, devolve
 *                   estoque e cupom;
 *      pending   -> nada muda (o comprador ainda pode aprovar no app);
 *      completed sem pspReferenceId salvo -> inconsistência rara (a
 *                   criação teve sucesso mas a resposta se perdeu):
 *                   registra ERROR para revisão manual, sem inventar ids.
 *  - Com pagamento criado (pspReferenceId): consulta o status real.
 *      COMPLETED  -> confirma (ledger + Telegram), uma única vez;
 *      AUTHORIZED -> marca AUTHORIZED, SEM lançar financeiro (o dinheiro
 *                    ainda está em processamento — nada de contar como
 *                    recebido antes do COMPLETED);
 *      CANCELLED/ERROR com estorno (REVERSED) após pago -> reembolso;
 *      estornos REFUNDED somando o total -> reembolso; parcial -> log;
 *      CANCELLED antes de pagar -> FAILED + pedido CANCELLED + estoque.
 *
 * A taxa do NuPay não é devolvida pela API de status: ela consta dos
 * relatórios de liquidação/conciliação da NuPay. Por isso o lançamento de
 * GATEWAY_FEE fica para a conciliação (feeCents null até lá) — nenhuma
 * taxa é estimada ou inventada.
 */
export async function syncNupayOrderPayment(orderId: number): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: true },
  });
  if (!order) return "pedido inexistente";
  const payment = order.payments[0];
  if (!payment || payment.provider !== "NUPAY") return "pagamento nao e NuPay";

  const sessionId = payment.providerOrderId;
  let pspReferenceId = payment.providerChargeId;

  /* --------------------- Ainda só existe a sessão --------------------- */
  if (!pspReferenceId) {
    if (!sessionId) return "nupay sem sessao";
    const session = await getNupaySession(sessionId);

    if (session.status === "canceled" || session.status === "expired") {
      if (payment.status === "PENDING") {
        await db.payment.update({
          where: { id: payment.id },
          data: { status: "FAILED" },
        });
        await db.order.update({
          where: { id: order.id },
          data: { status: "CANCELLED" },
        });
        await restoreStockAndCoupon(order.id);
        return `pagamento ${session.status === "canceled" ? "cancelado" : "expirado"} (NuPay)`;
      }
      return "sem mudanca";
    }

    if (session.status === "completed") {
      await db.integrationLog
        .create({
          data: {
            supplierId: order.supplierId,
            scope: "payment",
            level: "ERROR",
            message: `NuPay: sessão ${sessionId} do pedido ${order.code} está completed, mas o pspReferenceId não foi salvo — revisão manual necessária (${nupayEnv()}).`,
          },
        })
        .catch(() => undefined);
      return "nupay: sessao completed sem pagamento salvo";
    }

    if (session.status !== "approved") {
      return `sem mudanca (NuPay: sessao ${session.status})`;
    }

    // Sessão aprovada: cria o pagamento UMA vez a partir do approvalCode.
    if (!session.approvalCode) return "nupay: sessao aprovada sem approvalCode";
    const customer = order.customerId
      ? await db.customer.findUnique({ where: { id: order.customerId } })
      : null;
    const cpf = (customer?.cpfEnc ? decryptCpf(customer.cpfEnc) : "") || "";
    if (cpf.replace(/\D/g, "").length !== 11) {
      return "nupay: CPF do cliente indisponivel para criar o pagamento";
    }
    // O valor cobrado é o da opção que o comprador aprovou no app (pode
    // incluir juros do parcelamento com juros). Se diferir do total do
    // pedido, o valor aprovado prevalece e a diferença fica registrada.
    const approvedCents =
      session.selectedPaymentOption?.totalAmountCents ?? payment.grossCents;
    const created = await createNupayPaymentFromSession({
      merchantOrderReference: order.code,
      referenceId: order.code,
      approvalCode: session.approvalCode,
      amountCents: approvedCents,
      shopperCpf: cpf,
      items: [
        ...order.items.map((i) => ({
          id: String(i.productId ?? i.id),
          description: i.title,
          valueCents: i.unitPriceCents,
          quantity: i.quantity,
        })),
        ...(order.shippingCents > 0
          ? [
              {
                id: "frete",
                description: "Frete",
                valueCents: order.shippingCents,
                quantity: 1,
              },
            ]
          : []),
      ],
      callbackUrl: paymentCallbackUrl(),
    });
    if (!created.pspReferenceId) {
      return "nupay: criacao de pagamento sem pspReferenceId";
    }
    pspReferenceId = created.pspReferenceId;
    await db.payment.update({
      where: { id: payment.id },
      data: {
        providerChargeId: pspReferenceId,
        ...(approvedCents !== payment.grossCents
          ? { grossCents: approvedCents }
          : {}),
      },
    });
    if (approvedCents !== payment.grossCents) {
      payment.grossCents = approvedCents;
      await db.integrationLog
        .create({
          data: {
            supplierId: order.supplierId,
            scope: "payment",
            level: "INFO",
            message: `NuPay: pedido ${order.code} — valor aprovado no app (${approvedCents} centavos) difere do total do pedido; prevalece o valor aprovado.`,
          },
        })
        .catch(() => undefined);
    }
  }

  /* -------------------- Consulta o pagamento real -------------------- */
  const remote = await getNupayPaymentStatus(pspReferenceId);

  if (remote.status === "COMPLETED" && payment.status !== "PAID") {
    await markOrderPaid(order, payment, {
      providerLabel: "NuPay",
      methodLabel: "NuPay",
      feeCents: null,
    });
    return "pagamento confirmado";
  }

  if (remote.status === "AUTHORIZED" && payment.status === "PENDING") {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "AUTHORIZED" },
    });
    return "pagamento autorizado (NuPay, aguardando conclusao)";
  }

  // Estornos já concluídos na NuPay.
  const refundedTotal = remote.refunds
    .filter((r) => r.status === "REFUNDED")
    .reduce((acc, r) => acc + (r.amountCents ?? 0), 0);
  if (payment.status === "PAID" && refundedTotal > 0) {
    if (refundedTotal >= payment.grossCents) {
      await markOrderRefunded(order, payment, "NuPay");
      return "reembolso confirmado";
    }
    await db.integrationLog
      .create({
        data: {
          supplierId: order.supplierId,
          scope: "payment",
          level: "INFO",
          message: `NuPay: estorno parcial de ${refundedTotal} centavos detectado no pedido ${order.code} — conferir no financeiro.`,
        },
      })
      .catch(() => undefined);
    return "estorno parcial (NuPay)";
  }

  if (
    (remote.status === "CANCELLED" || remote.status === "ERROR") &&
    remote.code === "REVERSED" &&
    payment.status === "PAID"
  ) {
    await markOrderRefunded(order, payment, "NuPay");
    return "reembolso confirmado";
  }

  if (
    remote.status === "CANCELLED" &&
    (payment.status === "PENDING" || payment.status === "AUTHORIZED")
  ) {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    await db.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    await restoreStockAndCoupon(order.id);
    return "pagamento cancelado";
  }

  return `sem mudanca (NuPay: ${remote.status})`;
}

/** URL de notificação (webhook) dos pagamentos NuPay, com o token ?auth. */
export function paymentCallbackUrl(): string {
  const base = (
    process.env.NEXT_PUBLIC_WEBSITE_URL || "https://gauford.com.br"
  ).replace(/\/$/, "");
  const token = (
    process.env.NUPAY_CALLBACK_TOKEN ||
    process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN ||
    ""
  ).trim();
  return `${base}/api/payment/nupay${token ? `?auth=${encodeURIComponent(token)}` : ""}`;
}
