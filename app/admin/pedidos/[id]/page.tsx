import Link from "next/link";
import { notFound } from "next/navigation";

import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { ORDER_STATUS_LABEL } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import {
  cancelOrder,
  markDelivered,
  markShipped,
  markSupplierOrdered,
  refundPayment,
  syncPayment,
  updateTrackingStatus,
} from "@/lib/orders/actions";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";
const btnCls =
  "rounded bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#123058]";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { sync?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "PEDIDOS")) return <AccessDenied />;

  const id = Number(params.id);
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: { include: { product: true } },
      payments: true,
      supplier: true,
      customer: true,
    },
  });
  if (!order) notFound();

  const payment = order.payments[0];
  const ledger = await db.ledgerEntry.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "asc" },
  });
  const showFinancial = can(session.role, "FINANCEIRO");
  const paid = payment?.status === "PAID";
  const inQueue = ["PAID", "SUPPLIER_PENDING", "NEEDS_REVIEW"].includes(order.status);

  return (
    <div>
      <Link href="/admin/pedidos" className="text-sm text-amber-700 underline">
        ← Pedidos
      </Link>
      <div className="mb-4 mt-2 flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold text-[#0b1f3a]">{order.code}</h1>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
          {ORDER_STATUS_LABEL[order.status] || order.status}
        </span>
        <span className="text-sm text-slate-500">
          {order.createdAt.toLocaleString("pt-BR")}
        </span>
      </div>

      {searchParams.sync && (
        <p className="mb-4 rounded bg-blue-50 px-4 py-2 text-sm text-blue-800">
          Consulta ao PagBank: {searchParams.sync}
        </p>
      )}
      {inQueue && (
        <p className="mb-4 rounded bg-red-50 px-4 py-2 text-sm font-medium text-red-700">
          Pagamento confirmado — este pedido está na fila de processamento:
          compre no fornecedor e registre abaixo.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-2 font-semibold text-[#0b1f3a]">Cliente e entrega</h2>
            <p className="text-sm">
              {order.customerName} · {order.customerEmail}
              {order.customerPhone ? ` · ${order.customerPhone}` : ""}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {order.addressStreet}, {order.addressNumber}
              {order.addressExtra ? ` — ${order.addressExtra}` : ""}
              {order.addressDistrict ? `, ${order.addressDistrict}` : ""} —{" "}
              {order.addressCity}/{order.addressState} · CEP {order.addressZip}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-2 font-semibold text-[#0b1f3a]">Itens</h2>
            <ul className="divide-y text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="py-2">
                  <div className="flex justify-between">
                    <span>
                      {i.title} × {i.quantity}
                      {i.variantLabel ? ` — Tamanho: ${i.variantLabel}` : ""}
                      {i.colorLabel ? ` — Cor: ${i.colorLabel}` : ""}
                    </span>
                    <span>{brl(i.unitPriceCents * i.quantity)}</span>
                  </div>
                  {showFinancial && (
                    <p className="text-xs text-slate-400">
                      Custo unit.: {brl(i.unitCostCents)} · Frete unit.:{" "}
                      {brl(i.unitShippingCents)}
                      {i.product ? (
                        <>
                          {" "}·{" "}
                          <a
                            href={i.product.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-amber-700 underline"
                          >
                            Abrir no fornecedor
                          </a>
                        </>
                      ) : null}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-2 space-y-1 border-t pt-2 text-sm">
              <p className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{brl(order.subtotalCents)}</span>
              </p>
              {order.discountCents > 0 && (
                <p className="flex justify-between text-green-700">
                  <span>Desconto {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <span>−{brl(order.discountCents)}</span>
                </p>
              )}
              <p className="flex justify-between font-bold">
                <span>Total</span>
                <span>{brl(order.totalCents)}</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-2 font-semibold text-[#0b1f3a]">Pagamento (PagBank)</h2>
            {payment ? (
              <div className="space-y-1 text-sm">
                <p>
                  Situação: <strong>{payment.status}</strong> · Método:{" "}
                  {payment.method || "—"}
                </p>
                <p className="text-slate-600">
                  Valor: {brl(payment.grossCents)}
                  {showFinancial && payment.feeCents != null
                    ? ` · Taxa real: ${brl(payment.feeCents)} · Líquido: ${brl(payment.netCents ?? 0)}`
                    : ""}
                  {showFinancial && payment.feeCents == null
                    ? " · Taxa: não informada pela API do PagBank"
                    : ""}
                </p>
                <p className="break-all text-xs text-slate-400">
                  Pedido PagBank: {payment.providerOrderId || "—"} · Cobrança:{" "}
                  {payment.providerChargeId || "—"} · Referência:{" "}
                  {payment.referenceId}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <form action={syncPayment}>
                    <input type="hidden" name="id" value={order.id} />
                    <button type="submit" className={btnCls}>
                      Consultar PagBank
                    </button>
                  </form>
                  {showFinancial && paid && (
                    <form action={refundPayment}>
                      <input type="hidden" name="id" value={order.id} />
                      <button
                        type="submit"
                        className="rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
                      >
                        Reembolsar no PagBank
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Sem pagamento registrado.</p>
            )}
          </div>

          {showFinancial && ledger.length > 0 && (
            <div className="rounded-xl bg-white p-5 shadow">
              <h2 className="mb-2 font-semibold text-[#0b1f3a]">
                Lançamentos deste pedido
              </h2>
              <ul className="divide-y text-sm">
                {ledger.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3 py-1.5">
                    <span>
                      <span className="font-medium">{e.type}</span>{" "}
                      <span className="text-slate-500">{e.description}</span>{" "}
                      <span className="text-xs text-slate-400">
                        {e.realized ? "realizado" : "comprometido"}
                      </span>
                    </span>
                    <span className={e.amountCents < 0 ? "text-red-600" : "text-green-700"}>
                      {brl(e.amountCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">
              Compra no fornecedor
            </h2>
            <p className="text-sm text-slate-600">
              Fornecedor: {order.supplier?.name || "—"}
              {order.supplierOrderId
                ? ` · Pedido no fornecedor: ${order.supplierOrderId}`
                : ""}
            </p>
            <form action={markSupplierOrdered} className="mt-3">
              <input type="hidden" name="id" value={order.id} />
              <label className="block text-sm font-medium">
                Nº do pedido no fornecedor
                <input name="supplierOrderId" className={inputCls} defaultValue={order.supplierOrderId || ""} />
              </label>
              <button type="submit" className={`${btnCls} mt-3`}>
                Marcar como comprado no fornecedor
              </button>
            </form>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">Envio e rastreio</h2>
            {order.trackingCode && (
              <p className="mb-3 text-sm text-slate-600">
                Rastreio: <strong>{order.trackingCode}</strong>
                {order.carrier ? ` · ${order.carrier}` : ""} · Situação:{" "}
                {order.trackingStatus || "—"}
              </p>
            )}
            <form action={markShipped} className="space-y-3">
              <input type="hidden" name="id" value={order.id} />
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium">
                  Transportadora
                  <input name="carrier" className={inputCls} defaultValue={order.carrier || ""} />
                </label>
                <label className="block text-sm font-medium">
                  Código de rastreio
                  <input name="trackingCode" required className={inputCls} defaultValue={order.trackingCode || ""} />
                </label>
              </div>
              <button type="submit" className={btnCls}>
                Marcar como enviado
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
              <form action={updateTrackingStatus} className="flex items-end gap-2">
                <input type="hidden" name="id" value={order.id} />
                <label className="block text-sm font-medium">
                  Situação do rastreio
                  <input name="trackingStatus" className={inputCls} placeholder="Ex.: Saiu para entrega" />
                </label>
                <button type="submit" className={btnCls}>
                  Atualizar
                </button>
              </form>
              <form action={markDelivered}>
                <input type="hidden" name="id" value={order.id} />
                <button
                  type="submit"
                  className="rounded bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500"
                >
                  Marcar como entregue
                </button>
              </form>
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-red-700">Cancelar pedido</h2>
            <p className="mb-3 text-sm text-slate-500">
              Cancela pedidos ainda não despachados e devolve estoque e cupom.
              Se o pagamento já foi confirmado, use o reembolso no PagBank.
            </p>
            <form action={cancelOrder}>
              <input type="hidden" name="id" value={order.id} />
              <button
                type="submit"
                className="rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
              >
                Cancelar pedido
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
