import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { addExpense } from "@/lib/finance/actions";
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

export default async function FinancePage({
  searchParams,
}: {
  searchParams: { despesa?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "FINANCEIRO")) return <AccessDenied />;

  const [entries, pendingPayments, paidOrders] = await Promise.all([
    db.ledgerEntry.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    db.payment.findMany({
      where: { status: "PENDING" },
      select: { grossCents: true },
    }),
    db.order.findMany({
      where: { status: "PAID" },
      orderBy: { createdAt: "asc" },
      include: { items: true },
    }),
  ]);

  const sum = (
    list: typeof entries,
    type?: string,
    realized?: boolean,
  ) =>
    list
      .filter(
        (e) =>
          (type === undefined || e.type === type) &&
          (realized === undefined || e.realized === realized),
      )
      .reduce((a, e) => a + e.amountCents, 0);

  const received = sum(entries, "SALE", true);
  const fees = -sum(entries, "GATEWAY_FEE", true);
  const refunds = -sum(entries, "REFUND", true);
  const chargebacks = -sum(entries, "CHARGEBACK", true);
  const expenses = -sum(entries, "OPERATING_EXPENSE", true);
  const supplierRealized = -(sum(entries, "SUPPLIER_COST", true) + sum(entries, "SHIPPING", true));
  const committed = -(sum(entries, "SUPPLIER_COST", false) + sum(entries, "SHIPPING", false));
  const netRealized = sum(entries, undefined, true);
  const available = received - fees - refunds - chargebacks - expenses - supplierRealized;
  const toReceive = pendingPayments.reduce((a, p) => a + p.grossCents, 0);

  const cards = [
    { label: "Recebido (vendas confirmadas)", value: received },
    { label: "Disponível (recebido − taxas − reembolsos − despesas − custos pagos)", value: available },
    { label: "A receber (pagamentos pendentes)", value: toReceive },
    { label: "Comprometido com fornecedores (ainda não comprado)", value: committed },
    { label: "Taxas reais do PagBank", value: fees },
    { label: "Reembolsos e chargebacks", value: refunds + chargebacks },
    { label: "Despesas operacionais lançadas", value: expenses },
    { label: "Lucro líquido realizado (livro)", value: netRealized },
  ];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Financeiro</h1>

      {searchParams.despesa && (
        <p className="mb-4 rounded bg-green-50 px-4 py-2 text-sm text-green-700">
          Despesa lançada no livro. ✅
        </p>
      )}
      <p className="mb-4 max-w-3xl text-sm text-slate-500">
        Valores realizados vêm do livro de movimentações: pendente não conta
        como receita, estimativa não conta como despesa, e a taxa do PagBank
        só entra quando a API informa o valor real da transação.
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl bg-white p-4 shadow">
            <p
              className={`text-xl font-bold ${c.value < 0 ? "text-red-600" : "text-[#0b1f3a]"}`}
            >
              {brl(c.value)}
            </p>
            <p className="mt-1 text-sm text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-1 font-semibold text-[#0b1f3a]">
          Capital de giro — pedidos pagos aguardando compra no fornecedor
        </h2>
        <p className="mb-3 text-sm text-slate-500">
          É o dinheiro que precisa estar reservado para comprar e enviar os
          pedidos já pagos. Disponível após cumprir esses pedidos:{" "}
          <strong
            className={available - committed < 0 ? "text-red-600" : "text-green-700"}
          >
            {brl(available - committed)}
          </strong>
          {available - committed < 0 &&
            " — atenção: o disponível não cobre os custos comprometidos."}
        </p>
        {paidOrders.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum pedido pago aguardando compra no fornecedor. ✅
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {paidOrders.map((o) => {
              const cost = o.items.reduce(
                (a, i) => a + (i.unitCostCents + i.unitShippingCents) * i.quantity,
                0,
              );
              return (
                <li key={o.id} className="flex items-center gap-3 py-2">
                  <div>
                    <p className="font-medium">{o.code}</p>
                    <p className="text-xs text-slate-500">
                      {o.customerName} · venda {brl(o.totalCents)} ·{" "}
                      {o.createdAt.toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <p className="ml-auto font-semibold">{brl(cost)}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Livro de movimentações
          </h2>
          {entries.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhuma movimentação ainda. Vendas confirmadas, taxas,
              reembolsos e despesas aparecem aqui.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {entries.slice(0, 50).map((e) => (
                <li key={e.id} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">{e.type}</span>{" "}
                    <span className="text-slate-600">{e.description}</span>{" "}
                    <span className="block text-xs text-slate-400">
                      {e.createdAt.toLocaleString("pt-BR")} ·{" "}
                      {e.realized ? "realizado" : "comprometido"}
                    </span>
                  </span>
                  <span
                    className={`font-medium ${e.amountCents < 0 ? "text-red-600" : "text-green-700"}`}
                  >
                    {brl(e.amountCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form action={addExpense} className="h-fit rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Lançar despesa operacional
          </h2>
          <label className="block text-sm font-medium">
            Descrição
            <input name="description" required className={inputCls} placeholder="Ex.: Anúncios de dezembro" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Valor (R$)
            <input name="amount" required inputMode="decimal" className={inputCls} placeholder="0,00" />
          </label>
          <button
            type="submit"
            className="mt-4 w-full rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
          >
            Lançar despesa
          </button>
          <p className="mt-2 text-xs text-slate-400">
            A despesa entra como realizada e reduz o lucro do livro.
          </p>
        </form>
      </div>
    </div>
  );
}
