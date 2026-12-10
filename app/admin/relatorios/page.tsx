import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { de?: string; ate?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "FINANCEIRO")) return <AccessDenied />;

  const now = new Date();
  const from = searchParams.de
    ? new Date(`${searchParams.de}T00:00:00`)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = searchParams.ate
    ? new Date(`${searchParams.ate}T23:59:59`)
    : now;

  const orders = await db.order.findMany({
    where: {
      createdAt: { gte: from, lte: to },
      status: { notIn: ["CANCELLED"] },
    },
    include: {
      items: { include: { product: { include: { categoryRef: true } } } },
      payments: true,
      supplier: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const paidOrders = orders.filter((o) => o.payments[0]?.status === "PAID");
  const revenue = paidOrders.reduce((a, o) => a + o.totalCents, 0);
  const discounts = paidOrders.reduce((a, o) => a + o.discountCents, 0);
  const supplierCosts = paidOrders.reduce(
    (a, o) =>
      a +
      o.items.reduce(
        (x, i) => x + (i.unitCostCents + i.unitShippingCents) * i.quantity,
        0,
      ),
    0,
  );
  const feesKnown = paidOrders.reduce(
    (a, o) => a + (o.payments[0]?.feeCents ?? 0),
    0,
  );
  const feesUnknown = paidOrders.filter(
    (o) => o.payments[0] && o.payments[0].feeCents == null,
  ).length;
  const refunds = orders
    .filter((o) => o.status === "REFUNDED")
    .reduce((a, o) => a + o.totalCents, 0);
  const estimatedProfit = revenue - supplierCosts - feesKnown - refunds;

  type Agg = { name: string; qty: number; revenue: number; cost: number };
  const byProduct = new Map<string, Agg>();
  const bySupplier = new Map<string, Agg>();
  const byCategory = new Map<string, Agg>();
  for (const o of paidOrders) {
    for (const i of o.items) {
      const rev = i.unitPriceCents * i.quantity;
      const cost = (i.unitCostCents + i.unitShippingCents) * i.quantity;
      const bump = (map: Map<string, Agg>, name: string) => {
        const cur = map.get(name) || { name, qty: 0, revenue: 0, cost: 0 };
        cur.qty += i.quantity;
        cur.revenue += rev;
        cur.cost += cost;
        map.set(name, cur);
      };
      bump(byProduct, i.title);
      bump(bySupplier, o.supplier?.name || "Sem fornecedor");
      bump(byCategory, i.product?.categoryRef?.name || "Sem categoria");
    }
  }
  const byMethod = new Map<string, Agg>();
  const METHOD_LABEL: Record<string, string> = {
    PIX: "Pix",
    CREDIT_CARD: "Cartão de crédito",
    DEBIT_CARD: "Cartão de débito",
    BOLETO: "Boleto",
    CRYPTO: "Cripto",
  };
  for (const o of paidOrders) {
    const method = o.payments[0]?.method || "—";
    const cost = o.items.reduce(
      (x, i) => x + (i.unitCostCents + i.unitShippingCents) * i.quantity,
      0,
    );
    const cur = byMethod.get(method) || {
      name: METHOD_LABEL[method] || method,
      qty: 0,
      revenue: 0,
      cost: 0,
    };
    cur.qty += 1;
    cur.revenue += o.totalCents;
    cur.cost += cost;
    byMethod.set(method, cur);
  }

  const table = (title: string, rows: Agg[]) => (
    <div className="rounded-xl bg-white p-5 shadow">
      <h2 className="mb-3 font-semibold text-[#0b1f3a]">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">Sem vendas pagas no período.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Qtd.</th>
              <th className="px-3 py-2">Receita</th>
              <th className="px-3 py-2">Custo</th>
              <th className="px-3 py-2">Lucro bruto</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows
              .sort((a, b) => b.revenue - a.revenue)
              .map((r) => (
                <tr key={r.name}>
                  <td className="px-3 py-2 font-medium">{r.name}</td>
                  <td className="px-3 py-2">{r.qty}</td>
                  <td className="px-3 py-2">{brl(r.revenue)}</td>
                  <td className="px-3 py-2">{brl(r.cost)}</td>
                  <td
                    className={`px-3 py-2 font-medium ${r.revenue - r.cost < 0 ? "text-red-600" : "text-green-700"}`}
                  >
                    {brl(r.revenue - r.cost)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Lucros e relatórios
      </h1>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-2 text-sm">
        <label className="block font-medium">
          De
          <input type="date" name="de" defaultValue={from.toISOString().slice(0, 10)} className="mt-1 rounded border border-slate-300 px-3 py-2" />
        </label>
        <label className="block font-medium">
          Até
          <input type="date" name="ate" defaultValue={to.toISOString().slice(0, 10)} className="mt-1 rounded border border-slate-300 px-3 py-2" />
        </label>
        <button type="submit" className="rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white">
          Gerar relatório
        </button>
      </form>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-xl font-bold text-[#0b1f3a]">{brl(revenue)}</p>
          <p className="mt-1 text-sm text-slate-500">
            Receita de pedidos pagos ({paidOrders.length})
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-xl font-bold text-[#0b1f3a]">{brl(supplierCosts)}</p>
          <p className="mt-1 text-sm text-slate-500">Custos de fornecedor + frete</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-xl font-bold text-[#0b1f3a]">{brl(feesKnown)}</p>
          <p className="mt-1 text-sm text-slate-500">
            Taxas reais do PagBank{feesUnknown > 0 ? ` (${feesUnknown} pagamento(s) sem taxa informada)` : ""}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className={`text-xl font-bold ${estimatedProfit < 0 ? "text-red-600" : "text-[#0b1f3a]"}`}>
            {brl(estimatedProfit)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Lucro do período (receita − custos − taxas conhecidas − reembolsos de {brl(refunds)}; descontos dados: {brl(discounts)})
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {table("Por produto", Array.from(byProduct.values()))}
        {table("Por fornecedor", Array.from(bySupplier.values()))}
        {table("Por categoria", Array.from(byCategory.values()))}
        {table("Por forma de pagamento", Array.from(byMethod.values()))}
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Por pedido</h2>
          {paidOrders.length === 0 ? (
            <p className="text-sm text-slate-500">Sem pedidos pagos no período.</p>
          ) : (
            <ul className="divide-y text-sm">
              {paidOrders.map((o) => {
                const cost = o.items.reduce(
                  (x, i) => x + (i.unitCostCents + i.unitShippingCents) * i.quantity,
                  0,
                );
                const fee = o.payments[0]?.feeCents;
                const profit = o.totalCents - cost - (fee ?? 0);
                return (
                  <li key={o.id} className="flex justify-between gap-3 py-2">
                    <span>
                      <span className="font-medium">{o.code}</span>{" "}
                      <span className="text-slate-500">
                        {o.createdAt.toLocaleDateString("pt-BR")} · total{" "}
                        {brl(o.totalCents)} · custo {brl(cost)} · taxa{" "}
                        {fee != null ? brl(fee) : "não informada"}
                      </span>
                    </span>
                    <span className={`font-medium ${profit < 0 ? "text-red-600" : "text-green-700"}`}>
                      {brl(profit)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">
        O lucro por produto/categoria é bruto (antes das taxas do gateway e
        impostos); o lucro por pedido já desconta a taxa real quando o PagBank
        a informa.
      </p>
    </div>
  );
}
