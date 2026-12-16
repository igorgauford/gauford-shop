import ShopHeader from "@/components/shop/ShopHeader";
import { createSupportTicket } from "@/lib/support/actions";

export const dynamic = "force-dynamic";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

const FAQ = [
  {
    q: "Como compro na loja?",
    a: "Escolha o produto na Loja, clique em Comprar e pague com Pix, cartão de crédito, boleto ou criptomoedas (PagBank, Mercado Pago ou NOWPayments). Assim que o pagamento é confirmado, seu pedido entra em processamento e você acompanha tudo em Meus pedidos.",
  },
  {
    q: "Quais formas de pagamento são aceitas?",
    a: "Aceitamos Pix, cartão de crédito, boleto e criptomoedas, pelos gateways oficiais PagBank, Mercado Pago e NOWPayments. No Pix, você ganha 5% de desconto sobre o valor dos produtos.",
  },
  {
    q: "Qual é o prazo de entrega?",
    a: "Cada produto mostra o prazo estimado na própria página. O prazo conta a partir da confirmação do pagamento e o código de rastreio aparece em Meus pedidos quando o pedido é despachado.",
  },
  {
    q: "Como acompanho meu pedido?",
    a: "Entre em Minha conta e abra Meus pedidos: lá você vê a situação do pedido e o código de rastreio da transportadora.",
  },
  {
    q: "E se o produto atrasar ou vier com problema?",
    a: "Chama a gente pelo formulário abaixo informando o código do pedido. A gente verifica com o fornecedor e resolve: reposição, reembolso ou crédito, conforme o caso.",
  },
  {
    q: "Posso cancelar ou pedir reembolso?",
    a: "Se o pedido ainda não foi despachado, dá para cancelar pelo suporte. Depois do despacho, vale a política de devolução do produto; pedidos pagos e não entregues são reembolsados.",
  },
];

export default function SuportePage({
  searchParams,
}: {
  searchParams: { enviado?: string };
}) {
  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="suporte" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Suporte</h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            {FAQ.map((f) => (
              <details
                key={f.q}
                className="rounded-xl bg-white/5 px-5 py-4 open:bg-white/10"
              >
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {f.a}
                </p>
              </details>
            ))}
          </div>

          <div className="h-fit rounded-xl bg-white p-6 text-slate-900 shadow">
            <h2 className="font-semibold text-[#0b1f3a]">Fale com a gente</h2>
            {searchParams.enviado ? (
              <p className="mt-3 rounded bg-green-50 px-3 py-2 text-sm text-green-700">
                Mensagem enviada! A gente responde no seu e-mail. Obrigado pelo
                contato. ✅
              </p>
            ) : (
              <form action={createSupportTicket} className="mt-3 space-y-3">
                <label className="block text-sm font-medium">
                  Seu nome
                  <input name="name" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Seu e-mail
                  <input name="email" type="email" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Assunto (opcional)
                  <input
                    name="subject"
                    className={inputCls}
                    placeholder="Ex.: Pedido GF-123 atrasado"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Mensagem
                  <textarea name="message" required rows={5} className={inputCls} />
                </label>
                <button
                  type="submit"
                  className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
                >
                  Enviar mensagem
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
