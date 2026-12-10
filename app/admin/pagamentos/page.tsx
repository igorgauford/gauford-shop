import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncPayment } from "@/lib/orders/actions";
import { can } from "@/lib/permissions";
import { pagbankEnv } from "@/lib/payment/pagbank";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function PaymentsPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "FINANCEIRO")) return <AccessDenied />;

  const payments = await db.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: { order: true },
    take: 100,
  });

  const paid = payments.filter((p) => p.status === "PAID");
  const grossPaid = paid.reduce((a, p) => a + p.grossCents, 0);
  const feesKnown = paid.filter((p) => p.feeCents != null);
  const feesTotal = feesKnown.reduce((a, p) => a + (p.feeCents ?? 0), 0);
  const pending = payments.filter((p) => p.status === "PENDING");

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[#0b1f3a]">Pagamentos</h1>
      <p className="mb-4 text-sm text-slate-500">
        Gateway: PagBank (ambiente atual:{" "}
        <strong>
          {pagbankEnv() === "production" ? "produção" : "sandbox — testes"}
        </strong>
        ). A conciliação é feita reconsultando o PagBank: use “Consultar” em
        pagamentos pendentes para trazer a situação real.
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{brl(grossPaid)}</p>
          <p className="mt-1 text-sm text-slate-500">Recebido (confirmado)</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{brl(feesTotal)}</p>
          <p className="mt-1 text-sm text-slate-500">
            Taxas do PagBank (reais, {feesKnown.length} de {paid.length}{" "}
            pagamentos com taxa informada pela API)
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{brl(grossPaid - feesTotal)}</p>
          <p className="mt-1 text-sm text-slate-500">
            Líquido conhecido (recebido − taxas informadas)
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="text-2xl font-bold text-[#0b1f3a]">{pending.length}</p>
          <p className="mt-1 text-sm text-slate-500">Pagamentos pendentes</p>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow">
        {payments.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Nenhum pagamento do marketplace ainda.
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2">Pedido</th>
                <th className="px-4 py-2">Situação</th>
                <th className="px-4 py-2">Valor</th>
                <th className="px-4 py-2">Taxa real</th>
                <th className="px-4 py-2">Líquido</th>
                <th className="px-4 py-2">Criado</th>
                <th className="px-4 py-2">Conciliação</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 font-medium">{p.order.code}</td>
                  <td className="px-4 py-2">{p.status}</td>
                  <td className="px-4 py-2">{brl(p.grossCents)}</td>
                  <td className="px-4 py-2">
                    {p.feeCents != null ? brl(p.feeCents) : "não informada"}
                  </td>
                  <td className="px-4 py-2">
                    {p.netCents != null ? brl(p.netCents) : "—"}
                  </td>
                  <td className="px-4 py-2 text-slate-500">
                    {p.createdAt.toLocaleString("pt-BR")}
                  </td>
                  <td className="px-4 py-2">
                    {p.status === "PENDING" && p.providerOrderId ? (
                      <form action={syncPayment}>
                        <input type="hidden" name="id" value={p.orderId} />
                        <button type="submit" className="text-amber-700 underline">
                          Consultar PagBank
                        </button>
                      </form>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
