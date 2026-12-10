import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { pagbankEnv } from "@/lib/payment/pagbank";

export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="text-sm font-medium text-slate-900">{value}</span>
    </div>
  );
}

function Configured({ ok }: { ok: boolean }) {
  return (
    <span className={ok ? "font-medium text-emerald-600" : "font-medium text-red-600"}>
      {ok ? "Configurado" : "Não configurado"}
    </span>
  );
}

export default async function SettingsPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "CONFIGURACOES")) return <AccessDenied />;

  const env = process.env;
  const [pricing, suppliersTotal, suppliersActive, productsActive, productsDraft, adminUsers] =
    await Promise.all([
      db.pricingConfig.findUnique({ where: { id: 1 } }),
      db.supplier.count(),
      db.supplier.count({ where: { status: "ACTIVE" } }),
      db.marketplaceProduct.count({ where: { status: "ACTIVE" } }),
      db.marketplaceProduct.count({ where: { status: "DRAFT" } }),
      db.adminUser.count({ where: { active: true } }),
    ]);

  const production = pagbankEnv() === "production";

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold text-slate-900">Configurações gerais</h1>
      <p className="mt-1 text-sm text-slate-500">
        Estado atual do sistema. Por segurança, esta página mostra apenas se cada credencial
        está configurada — nunca o valor dela. Alterações de credenciais e variáveis são feitas
        no painel do Render (Environment) e entram no ar no deploy seguinte.
      </p>

      <section className="mt-6 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">PagBank (gateway de pagamento)</h2>
        <div className="mt-2">
          <Row label="Ambiente atual" value={production ? "Produção" : "Sandbox (testes)"} />
        </div>
        <div className="-mt-2">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">Token de produção configurado</span>
            <Configured ok={!!env.PAGSEGURO_TOKEN} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">Token sandbox configurado</span>
            <Configured ok={!!env.PAGSEGURO_SANDBOX_TOKEN} />
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <span className="text-sm text-slate-600">Token de autenticação do webhook</span>
            <Configured ok={!!env.PAGSEGURO_CALLBACK_QUERY_TOKEN} />
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Sistema e integrações</h2>
        <div className="mt-2">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">Banco de dados (DATABASE_URL)</span>
            <Configured ok={!!env.DATABASE_URL} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">Bot do Telegram (avisos de venda)</span>
            <Configured ok={!!env.TELEGRAM_BOT_TOKEN && !!env.TELEGRAM_BOT_CHAT_ID} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">Sincronização automática (CRON_SECRET)</span>
            <Configured ok={!!env.CRON_SECRET} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">
              Chave de criptografia dos fornecedores
            </span>
            <Configured ok={!!env.SUPPLIER_SECRET_KEY} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
            <span className="text-sm text-slate-600">URL pública do site (NEXT_PUBLIC_WEBSITE_URL)</span>
            <span className="text-sm">
              {env.NEXT_PUBLIC_WEBSITE_URL ? (
                <span className="font-medium text-slate-900">{env.NEXT_PUBLIC_WEBSITE_URL}</span>
              ) : (
                <Configured ok={false} />
              )}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <span className="text-sm text-slate-600">Chave da API de produtos (Coins)</span>
            <Configured ok={!!env.WEBSITE_API_KEY} />
          </div>
        </div>
        {!env.NEXT_PUBLIC_WEBSITE_URL && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            A URL pública ainda não está configurada. O checkout já funciona sem ela (usa o
            endereço real da requisição), mas ela é necessária para concluir a conexão OAuth com
            o Mercado Livre. Configure no Render: NEXT_PUBLIC_WEBSITE_URL =
            https://gauford-shop.onrender.com
          </p>
        )}
      </section>

      <section className="mt-4 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Resumo da operação</h2>
        <div className="mt-2">
          <Row label="Fornecedores cadastrados" value={String(suppliersTotal)} />
          <Row label="Fornecedores ativos" value={String(suppliersActive)} />
          <Row label="Produtos ativos na loja" value={String(productsActive)} />
          <Row label="Produtos em rascunho" value={String(productsDraft)} />
          <Row label="Administradores ativos" value={String(adminUsers)} />
          {pricing && (
            <>
              <Row
                label="Margem desejada (precificação)"
                value={`${pricing.desiredMarginPercent}%`}
              />
              <Row
                label="Margem mínima (pausa automática)"
                value={`${pricing.minMarginPercent}%`}
              />
              <Row
                label="Taxa do gateway considerada no preço"
                value={`${pricing.gatewayFeePercent}% + R$ ${(pricing.gatewayFixedFeeCents / 100).toFixed(2)}`}
              />
              <Row label="Imposto considerado no preço" value={`${pricing.taxPercent}%`} />
            </>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Margens e taxas de precificação são ajustadas em Precificação. Usuários e funções, em
          Segurança e permissões.
        </p>
      </section>
    </div>
  );
}
