import ShopHeader from "@/components/shop/ShopHeader";
import TransitionLink from "@/components/animations/Link";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  return (
    <div>
      <ShopHeader />
      <main className="mx-auto max-w-6xl px-4 pb-16 text-slate-100">
        <h1 className="mt-4 text-3xl font-bold">Sobre a Gauford Shop</h1>

        <div className="mt-6 space-y-4 rounded-xl bg-slate-900/70 p-6 text-sm leading-relaxed text-slate-200">
          <p>
            A <strong>Gauford Shop</strong> é a loja do Gauford: nasceu na
            comunidade gamer e cresceu para um marketplace completo, com produtos
            de fornecedores parceiros selecionados — sempre com o mesmo cuidado de quem joga e
            conhece a comunidade.
          </p>
          <p>
            Aqui você compra com <strong>Pix, cartão de crédito, boleto ou criptomoedas (PagBank, Mercado Pago e NOWPayments)</strong>, acompanha seu pedido em tempo
            real em <strong>Meus pedidos</strong> e recebe o código de rastreio assim que o
            produto é despachado. Cada produto mostra preço, disponibilidade e prazo estimado
            antes da compra, sem surpresa.
          </p>
          <p>
            Nosso compromisso: preço claro, confirmação de pagamento automática, suporte de
            verdade quando algo sai do esperado e reembolso quando o problema é nosso ou do
            fornecedor. Se precisar, chama a gente no{" "}
            <TransitionLink href="/suporte" className="font-semibold text-emerald-400 underline">
              Atendimento
            </TransitionLink>
            .
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-900/70 p-5">
            <p className="text-2xl">⚡</p>
            <h2 className="mt-2 font-semibold">Confirmação automática</h2>
            <p className="mt-1 text-sm text-slate-300">
              Pagou no Pix, o PagBank confirma e seu pedido entra em processamento na hora.
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-5">
            <p className="text-2xl">📦</p>
            <h2 className="mt-2 font-semibold">Rastreio do pedido</h2>
            <p className="mt-1 text-sm text-slate-300">
              Despachou, você recebe a transportadora e o código de rastreio em Meus pedidos.
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-5">
            <p className="text-2xl">🛡️</p>
            <h2 className="mt-2 font-semibold">Compra protegida</h2>
            <p className="mt-1 text-sm text-slate-300">
              Problema com o produto? A gente resolve com o fornecedor: reposição, crédito ou
              reembolso.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <TransitionLink
            href="/loja"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Ver a loja
          </TransitionLink>
          <TransitionLink
            href="/suporte"
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
          >
            Falar com o atendimento
          </TransitionLink>
        </div>
      </main>
    </div>
  );
}
