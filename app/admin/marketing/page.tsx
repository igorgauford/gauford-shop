import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  createCoupon,
  createEvent,
  toggleCoupon,
  toggleEvent,
} from "@/lib/marketing/actions";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

function toggleBtn(active: boolean, label: [string, string]) {
  return (
    <button
      type="submit"
      className={`rounded-full px-2 py-1 text-xs font-semibold ${
        active ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"
      }`}
    >
      {active ? label[0] : label[1]}
    </button>
  );
}

export default async function MarketingPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "MARKETING")) return <AccessDenied />;

  const [events, coupons] = await Promise.all([
    db.event.findMany({ orderBy: { startsAt: "desc" } }),
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Marketing e cupons
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">Eventos</h2>
            {events.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nenhum evento cadastrado. Os eventos ativos aparecem na página
                pública /eventos.
              </p>
            ) : (
              <ul className="divide-y text-sm">
                {events.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2">
                    <div>
                      <p className="font-medium">{e.title}</p>
                      <p className="text-xs text-slate-500">
                        {e.startsAt.toLocaleString("pt-BR")}
                        {e.endsAt
                          ? ` até ${e.endsAt.toLocaleString("pt-BR")}`
                          : ""}
                      </p>
                    </div>
                    <form action={toggleEvent} className="ml-auto">
                      <input type="hidden" name="id" value={e.id} />
                      <input
                        type="hidden"
                        name="active"
                        value={e.active ? "false" : "true"}
                      />
                      {toggleBtn(e.active, ["Ativo", "Inativo"])}
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form action={createEvent} className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">Novo evento</h2>
            <div className="space-y-3">
              <label className="block text-sm font-medium">
                Título
                <input name="title" required className={inputCls} />
              </label>
              <label className="block text-sm font-medium">
                Descrição
                <textarea name="description" rows={2} className={inputCls} />
              </label>
              <label className="block text-sm font-medium">
                URL da imagem (opcional)
                <input name="imageUrl" type="url" className={inputCls} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium">
                  Início
                  <input name="startsAt" type="datetime-local" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Fim (opcional)
                  <input name="endsAt" type="datetime-local" className={inputCls} />
                </label>
              </div>
            </div>
            <button
              type="submit"
              className="mt-3 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
            >
              Criar evento
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">Cupons</h2>
            {coupons.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nenhum cupom criado. Cupons ativos podem ser usados no
                checkout da loja.
              </p>
            ) : (
              <ul className="divide-y text-sm">
                {coupons.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-2">
                    <div>
                      <p className="font-medium tracking-wide">{c.code}</p>
                      <p className="text-xs text-slate-500">
                        {c.type === "PERCENT"
                          ? `${c.value}% de desconto`
                          : `${(c.value / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} de desconto`}
                        {" · "}
                        {c.usedCount} uso(s)
                        {c.maxUses ? ` de ${c.maxUses}` : ""}
                        {c.expiresAt
                          ? ` · expira ${c.expiresAt.toLocaleDateString("pt-BR")}`
                          : ""}
                      </p>
                    </div>
                    <form action={toggleCoupon} className="ml-auto">
                      <input type="hidden" name="id" value={c.id} />
                      <input
                        type="hidden"
                        name="active"
                        value={c.active ? "false" : "true"}
                      />
                      {toggleBtn(c.active, ["Ativo", "Inativo"])}
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form action={createCoupon} className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-3 font-semibold text-[#0b1f3a]">Novo cupom</h2>
            <div className="space-y-3">
              <label className="block text-sm font-medium">
                Código
                <input
                  name="code"
                  required
                  className={`${inputCls} uppercase`}
                  placeholder="Ex.: BEMVINDO10"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium">
                  Tipo
                  <select name="type" className={inputCls} defaultValue="PERCENT">
                    <option value="PERCENT">Porcentagem (%)</option>
                    <option value="FIXED">Valor fixo (R$)</option>
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Valor
                  <input
                    name="value"
                    required
                    inputMode="decimal"
                    className={inputCls}
                    placeholder="10 ou 25,00"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Expira em (opcional)
                  <input name="expiresAt" type="date" className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Máx. de usos (opcional)
                  <input name="maxUses" type="number" min={1} className={inputCls} />
                </label>
              </div>
            </div>
            <button
              type="submit"
              className="mt-3 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
            >
              Criar cupom
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
