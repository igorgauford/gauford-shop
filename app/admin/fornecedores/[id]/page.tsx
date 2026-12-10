import { notFound } from "next/navigation";

import SupplierForm from "@/components/admin/SupplierForm";
import { brl } from "@/components/shop/ProductMiniCard";
import { db } from "@/lib/db";
import { getSupplierMetrics } from "@/lib/suppliers/metrics";

export const dynamic = "force-dynamic";

const MODE_INFO: Record<string, { title: string; allowed: string[]; denied: string[] }> = {
  API_FULL: {
    title: "API completa (quando o parceiro autoriza)",
    allowed: [
      "Consultar catálogo, preços e disponibilidade",
      "Sincronizar preços e estoque",
      "Encaminhar pedidos pela API, se o parceiro permitir",
    ],
    denied: ["Comprar fora das operações que a API do parceiro documenta"],
  },
  API_CATALOG: {
    title: "API de catálogo (somente leitura)",
    allowed: [
      "Consultar catálogo, preços e disponibilidade via API oficial",
      "Sincronizar preços para conferência no painel",
    ],
    denied: [
      "Compra automática em nome do cliente — a API não permite",
      "Pedidos pagos vão para a fila de processamento assistido",
    ],
  },
  AFFILIATE: {
    title: "Afiliado",
    allowed: ["Exibir produtos com link de afiliado para o site do parceiro"],
    denied: [
      "Venda e pagamento acontecem no site do parceiro, não nesta loja",
      "Sem acesso a pedidos, preços em tempo real ou estoque",
    ],
  },
  MANUAL: {
    title: "Manual (sem integração)",
    allowed: [
      "Cadastro manual de produtos e preços no painel",
      "Importação de rascunhos por link (sem copiar dados do site)",
    ],
    denied: ["Sem sincronização automática de preço/estoque"],
  },
};

export default async function EditSupplierPage({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!id) notFound();
  const supplier = await db.supplier.findUnique({ where: { id } });
  if (!supplier) notFound();

  const [productCounts, orders, logs, priceChanges] = await Promise.all([
    db.marketplaceProduct.groupBy({
      by: ["status"],
      where: { supplierId: id },
      _count: true,
    }),
    db.order.findMany({
      where: { supplierId: id, status: { not: "CANCELLED" } },
      select: { totalCents: true },
    }),
    db.integrationLog.findMany({
      where: { supplierId: id },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    db.priceHistory.findMany({
      where: { product: { supplierId: id } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { product: { select: { title: true } } },
    }),
  ]);
  const totalProducts = productCounts.reduce((a, c) => a + c._count, 0);
  const metrics = await getSupplierMetrics(id);
  const revenue = orders.reduce((a, o) => a + o.totalCents, 0);
  const mode = MODE_INFO[supplier.integrationMode] ?? MODE_INFO.MANUAL;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Editar fornecedor — {supplier.name}
      </h1>
      <SupplierForm supplier={supplier} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Resumo</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Produtos cadastrados</dt>
              <dd className="font-medium">{totalProducts}</dd>
            </div>
            {productCounts.map((c) => (
              <div key={c.status} className="flex justify-between">
                <dt className="text-slate-500">· {c.status}</dt>
                <dd>{c._count}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t pt-2">
              <dt className="text-slate-500">Pedidos (não cancelados)</dt>
              <dd className="font-medium">{orders.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Valor total desses pedidos</dt>
              <dd className="font-medium">{brl(revenue)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Última sincronização</dt>
              <dd>
                {supplier.lastSyncAt
                  ? supplier.lastSyncAt.toLocaleString("pt-BR")
                  : "nunca"}
              </dd>
            </div>
            {supplier.lastError && (
              <div className="flex justify-between">
                <dt className="text-slate-500">Último erro</dt>
                <dd className="text-red-600">{supplier.lastError}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-1 font-semibold text-[#0b1f3a]">
            Operações permitidas
          </h2>
          <p className="mb-3 text-sm text-slate-500">
            Modo de integração: <strong>{mode.title}</strong>
          </p>
          <ul className="space-y-1 text-sm">
            {mode.allowed.map((a) => (
              <li key={a}>✅ {a}</li>
            ))}
            {mode.denied.map((d) => (
              <li key={d} className="text-slate-500">
                🚫 {d}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-400">
            Regra da loja: nenhuma integração compra como se fosse um
            consumidor nem guarda senha pessoal de marketplace. Só APIs
            oficiais e autorizadas.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">
          Desempenho (dados reais)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Confiabilidade</p>
            {metrics.reliability != null ? (
              <p
                className={`text-2xl font-bold ${
                  metrics.reliability >= 80
                    ? "text-emerald-600"
                    : metrics.reliability >= 50
                      ? "text-amber-600"
                      : "text-red-600"
                }`}
              >
                {metrics.reliability}
                <span className="text-sm font-medium text-slate-400">/100</span>
              </p>
            ) : (
              <p className="text-sm font-medium text-slate-500">
                Sem dados ainda
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500">Pedidos entregues</p>
            <p className="text-2xl font-bold text-[#0b1f3a]">
              {metrics.deliveredCount}
            </p>
            <p className="text-xs text-slate-400">
              {metrics.avgRealDeliveryDays != null
                ? `tempo médio até a entrega: ${String(metrics.avgRealDeliveryDays).replace(".", ",")} dia(s)`
                : "tempo de entrega: sem entregas ainda"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Cancelados após pagamento
            </p>
            <p className="text-2xl font-bold text-[#0b1f3a]">
              {metrics.paidThenCancelled}
            </p>
            <p className="text-xs text-slate-400">
              {metrics.cancelRatePercent != null
                ? `taxa de ${String(metrics.cancelRatePercent).replace(".", ",")}% dos pedidos resolvidos`
                : "sem pedidos resolvidos ainda"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Integrações (30 dias)
            </p>
            <p className="text-2xl font-bold text-[#0b1f3a]">
              {metrics.logsTotal30d}
            </p>
            <p className="text-xs text-slate-400">
              {metrics.failureRatePercent != null
                ? `${metrics.logsErrors30d} erro(s) · taxa de falha de ${String(metrics.failureRatePercent).replace(".", ",")}%`
                : "nenhum registro no período"}
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Prazo médio prometido nos produtos:{" "}
          {metrics.avgPromisedDays != null
            ? `${String(metrics.avgPromisedDays).replace(".", ",")} dia(s)`
            : "não informado"}
          . O tempo até a entrega usa a última atualização dos pedidos
          entregues. A confiabilidade combina taxa de falhas das
          integrações, cancelamentos após pagamento e o último erro
          registrado — e também entra na pontuação de oportunidades dos
          produtos deste fornecedor.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Histórico de integrações
          </h2>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum registro ainda (importações, sincronizações e pagamentos
              aparecem aqui).
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {logs.map((l) => (
                <li key={l.id} className="py-2">
                  <p>
                    <span
                      className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        l.level === "ERROR"
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {l.scope}
                    </span>
                    {l.message}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {l.createdAt.toLocaleString("pt-BR")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Últimas alterações de preço
          </h2>
          {priceChanges.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhuma alteração registrada.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {priceChanges.map((h) => (
                <li key={h.id} className="py-2">
                  <p className="font-medium">{h.product.title}</p>
                  <p className="text-xs text-slate-500">
                    Custo {brl(h.costCents)} · Venda {brl(h.salePriceCents)} ·{" "}
                    {h.reason} · {h.createdAt.toLocaleString("pt-BR")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
