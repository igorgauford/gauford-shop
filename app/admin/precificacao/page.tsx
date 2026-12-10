import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { recalculatePrices, savePricingConfig } from "@/lib/pricing/actions";
import { getPricingConfig } from "@/lib/pricing/config";
import { profitAtPrice, suggestedPrice } from "@/lib/pricing/engine";

export const dynamic = "force-dynamic";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

function pct(v: number): string {
  return String(v).replace(".", ",");
}

function reaisInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: { salvo?: string; recalc?: string; pausados?: string; limitados?: string };
}) {
  const session = getAdminSession();
  if (!session || !can(session.role, "PRECIFICACAO")) return <AccessDenied />;

  const config = await getPricingConfig();
  const products = await db.marketplaceProduct.findMany({
    where: { status: { not: "ARCHIVED" } },
    include: { supplier: true },
    orderBy: { title: "asc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Precificação</h1>

      {searchParams.salvo && (
        <p className="mb-4 rounded bg-green-50 px-4 py-2 text-sm text-green-700">
          Configuração salva. ✅
        </p>
      )}
      {searchParams.recalc !== undefined && (
        <p className="mb-4 rounded bg-green-50 px-4 py-2 text-sm text-green-700">
          Recálculo concluído: {searchParams.recalc} preço(s) atualizado(s) e{" "}
          {searchParams.pausados} produto(s) pausado(s) por margem abaixo da
          mínima. ✅
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form action={savePricingConfig} className="h-fit rounded-xl bg-white p-5 shadow">
          <h2 className="mb-1 font-semibold text-[#0b1f3a]">Regras de preço</h2>
          <p className="mb-4 text-sm text-slate-500">
            A margem é calculada sobre o preço de venda, já descontando custo,
            frete, taxa do PagBank e impostos. As taxas aqui são estimativas
            para formar preço — o lucro real usa sempre a taxa verdadeira da
            transação.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Margem desejada (%)
              <input name="desiredMargin" inputMode="decimal" defaultValue={pct(config.desiredMarginPercent)} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Margem mínima (%) — abaixo disso, pausa
              <input name="minMargin" inputMode="decimal" defaultValue={pct(config.minMarginPercent)} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Markup sobre custos (%) — opcional
              <input name="markup" inputMode="decimal" defaultValue={config.markupPercent != null ? pct(config.markupPercent) : ""} className={inputCls} placeholder="Vazio = usa a margem" />
            </label>
            <label className="block text-sm font-medium">
              Preço mínimo (R$)
              <input name="minPrice" inputMode="decimal" defaultValue={reaisInput(config.minPriceCents)} className={inputCls} placeholder="0,00" />
            </label>
            <label className="block text-sm font-medium">
              Taxa do gateway (%)
              <input name="gatewayFeePercent" inputMode="decimal" defaultValue={pct(config.gatewayFeePercent)} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Taxa fixa do gateway (R$)
              <input name="gatewayFixedFee" inputMode="decimal" defaultValue={reaisInput(config.gatewayFixedFeeCents)} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Impostos (%)
              <input name="taxPercent" inputMode="decimal" defaultValue={pct(config.taxPercent)} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Arredondamento comercial (R$)
              <input name="roundingStep" inputMode="decimal" defaultValue={(config.roundingStepCents / 100).toFixed(2).replace(".", ",")} className={inputCls} />
            </label>
            <label className="block text-sm font-medium">
              Limite de variação por recálculo (%)
              <input name="maxVariation" inputMode="decimal" defaultValue={config.maxVariationPercent != null ? pct(config.maxVariationPercent) : ""} className={inputCls} placeholder="Vazio = sem limite" />
            </label>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Prioridade da margem: a do produto, depois a da categoria, depois a
            do fornecedor — estas regras globais valem quando nenhuma delas
            está definida.
          </p>
          <button
            type="submit"
            className="mt-4 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
          >
            Salvar regras
          </button>
        </form>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-1 font-semibold text-[#0b1f3a]">
            Preços atuais × sugeridos
          </h2>
          <p className="mb-4 text-sm text-slate-500">
            O recálculo atualiza o preço de venda de todos os produtos a
            partir dos custos atuais e pausa quem ficar abaixo da margem
            mínima.
          </p>
          {products.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum produto cadastrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Produto</th>
                    <th className="px-3 py-2">Atual</th>
                    <th className="px-3 py-2">Sugerido</th>
                    <th className="px-3 py-2">Margem atual</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {products.map((p) => {
                    const suggestion = suggestedPrice(
                      { costCents: p.costCents, shippingCents: p.shippingCents },
                      config,
                      p.supplier,
                    );
                    const current = profitAtPrice(
                      { costCents: p.costCents, shippingCents: p.shippingCents },
                      p.salePriceCents,
                      config,
                      p.supplier,
                    );
                    return (
                      <tr key={p.id}>
                        <td className="px-3 py-2">
                          <p className="font-medium">{p.title}</p>
                          <p className="text-xs text-slate-400">{p.status}</p>
                        </td>
                        <td className="px-3 py-2">{brl(p.salePriceCents)}</td>
                        <td className="px-3 py-2">
                          {suggestion ? brl(suggestion.salePriceCents) : "—"}
                        </td>
                        <td
                          className={`px-3 py-2 font-medium ${
                            current.marginPercent < config.minMarginPercent
                              ? "text-red-600"
                              : "text-green-700"
                          }`}
                        >
                          {p.salePriceCents > 0
                            ? `${current.marginPercent.toFixed(1).replace(".", ",")}%`
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <form action={recalculatePrices} className="mt-4">
            <button
              type="submit"
              className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
            >
              Recalcular preços e aplicar regras
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
