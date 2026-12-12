import { db } from "@/lib/db";
import {
  markOrderPaid,
  markOrderRefunded,
  restoreStockAndCoupon,
} from "@/lib/payment/effects";
import { getNowpaymentsPayment } from "@/lib/payment/nowpayments";

/**
 * Sincroniza um pedido pago via NOWPayments consultando a API oficial —
 * nunca o corpo do IPN (o IPN só localiza o pedido e grava o payment_id;
 * o status real é reconsultado aqui, como nos demais gateways).
 *
 * Máquina de estados (payment_status da NOWPayments):
 *  - finished       -> confirma a venda UMA vez (ledger + Telegram).
 *                      É o ÚNICO status final de pagamento, segundo o
 *                      guia oficial ("Only act on finished").
 *  - refunded       -> após pago, reembolso; antes de pagar, só log.
 *  - failed/expired -> pagamento FAILED, pedido CANCELLED, devolve
 *                      estoque e cupom (o prazo de pagamento da invoice
 *                      é de 7 dias; expirado não recebe mais IPN).
 *  - partially_paid -> o cliente pagou MENOS que o devido: NÃO confirma,
 *                      registra ERROR para revisão manual do lojista.
 *  - waiting/confirming/confirmed/sending -> em processamento, nada muda.
 *
 * Sem payment_id conhecido (nenhum IPN chegou ainda), não há o que
 * consultar na API — a listagem por invoice exige o login da conta
 * (JWT), que NÃO é credencial de servidor. O IPN é o canal desenhado
 * para isso e chega a cada mudança de status.
 *
 * A taxa da NOWPayments vem denominada na criptomoeda da operação, não
 * em BRL: como no NuPay, o lançamento de GATEWAY_FEE fica para a
 * conciliação (feeCents null até lá) — nenhuma taxa é estimada.
 */
export async function syncNowpaymentsOrderPayment(
  orderId: number,
): Promise<string> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: true },
  });
  if (!order) return "pedido inexistente";
  const payment = order.payments[0];
  if (!payment || payment.provider !== "NOWPAYMENTS") {
    return "pagamento nao e NOWPayments";
  }

  if (!payment.providerChargeId) {
    return payment.status === "PAID"
      ? "ja pago"
      : "aguardando primeiro aviso da NOWPayments";
  }

  const remote = await getNowpaymentsPayment(payment.providerChargeId);
  const status = String(remote.payment_status || "");

  if (status === "finished") {
    if (payment.status === "PAID") return "ja pago";
    await markOrderPaid(order, payment, {
      providerLabel: "NOWPayments",
      methodLabel: "Criptomoedas (NOWPayments)",
      feeCents: null,
    });
    return "pagamento confirmado";
  }

  if (status === "refunded") {
    if (payment.status === "PAID") {
      await markOrderRefunded(order, payment, "NOWPayments");
      return "reembolso confirmado";
    }
    return "reembolso antes da confirmacao (ignorado)";
  }

  if (status === "failed" || status === "expired") {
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
      return `pagamento ${status === "expired" ? "expirado" : "falhou"}`;
    }
    return "ja encerrado";
  }

  if (status === "partially_paid") {
    await db.integrationLog
      .create({
        data: {
          scope: "payment",
          level: "ERROR",
          message: `Pedido ${order.code}: pagamento PARCIAL em cripto na NOWPayments (pago ${remote.actually_paid ?? "?"} de ${remote.pay_amount ?? "?"} ${remote.pay_currency ?? ""}). Pedido NÃO confirmado — revisão manual necessária.`,
        },
      })
      .catch(() => undefined);
    return "pagamento parcial — revisão manual";
  }

  return `em processamento (${status || "desconhecido"})`;
}
