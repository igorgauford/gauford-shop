import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  createBanner,
  createCoupon,
  createEvent,
  deleteBanner,
  toggleBanner,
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

  const [events, coupons, banners] = await Promise.all([
    db.event.findMany({ orderBy: { startsAt: "desc" } }),
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    db.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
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
      <div className="mt-6 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-[#0b1f3a]">
          Banners da página inicial
        </h2>
        {banners.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum banner ainda. Crie o primeiro abaixo — os principais
            aparecem no carrossel do topo da home e os de campanha, no meio
            da página.
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {banners.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2">
                <div>
                  <p className="font-medium">{b.title}</p>
                  <p className="text-xs text-slate-500">
                    {b.subtitle || "sem subtítulo"}
                    {b.linkUrl ? ` · link: ${b.linkUrl}` : ""} ·{" "}
                    {b.position === "campanha" ? "campanha" : "principal"} ·
                    ordem {b.sortOrder}
                  </p>
                </div>
                <form action={toggleBanner} className="ml-auto">
                  <input type="hidden" name="id" value={b.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={b.active ? "false" : "true"}
                  />
                  {toggleBtn(b.active, ["Ativo", "Inativo"])}
                </form>
                <form action={deleteBanner}>
                  <input type="hidden" name="id" value={b.id} />
                  <button
                    type="submit"
                    className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700"
                  >
                    Excluir
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}

        <form
          action={createBanner}
          className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2"
        >
          <label className="block text-sm font-medium">
            Título *
            <input name="title" required className={inputCls} placeholder="Ex.: Semana do Gamer" />
          </label>
          <label className="block text-sm font-medium">
            Posição
            <select name="position" className={inputCls} defaultValue="principal">
              <option value="principal">Principal (carrossel do topo)</option>
              <option value="campanha">Campanha (meio da home)</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Ordem de exibição
            <input name="sortOrder" type="number" defaultValue={0} className={inputCls} />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Subtítulo
            <input name="subtitle" className={inputCls} placeholder="Ex.: Ofertas selecionadas com Pix" />
          </label>
          <label className="block text-sm font-medium">
            URL da imagem (opcional)
            <input name="imageUrl" type="url" className={inputCls} placeholder="https://…" />
          </label>
          <label className="block text-sm font-medium">
            Link ao clicar (opcional)
            <input name="linkUrl" className={inputCls} placeholder="/loja?ofertas=1" />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white"
            >
              Criar banner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
