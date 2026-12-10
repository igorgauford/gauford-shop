import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import { createMarketplaceOrder } from "@/lib/checkout/actions";
import { readCart } from "@/lib/cart";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { pagbankEnv } from "@/lib/payment/pagbank";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

const ERRORS: Record<string, string> = {
  dados: "Confira os dados: nome, e-mail, CPF (11 dígitos), endereço completo e UF são obrigatórios.",
  estoque: "Quantidade maior que o estoque disponível.",
  cupom: "Cupom inválido, expirado ou esgotado.",
  pagbank: "Não foi possível gerar o Pix agora. Tente novamente em instantes.",
  cartao: "Pagamento com cartão não aprovado. Confira os dados do cartão ou pague com Pix.",
};

type Line = {
  id: number;
  title: string;
  qty: number;
  unitPrice: number;
  unitShipping: number;
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: { produto?: string; qtd?: string; erro?: string };
}) {
  const singleId = Number(searchParams.produto || 0);
  let lines: Line[] = [];

  if (singleId) {
    const product = await db.marketplaceProduct.findUnique({
      where: { id: singleId },
    });
    if (!product || product.status !== "ACTIVE") notFound();
    const qty = Math.max(1, Number(searchParams.qtd || 1) || 1);
    lines = [
      {
        id: product.id,
        title: product.title,
        qty,
        unitPrice: product.salePriceCents,
        unitShipping: product.shippingCents,
      },
    ];
  } else {
    const cart = readCart();
    if (cart.length === 0) redirect("/loja");
    const products = await db.marketplaceProduct.findMany({
      where: { id: { in: cart.map((i) => i.productId) } },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    for (const item of cart) {
      const p = byId.get(item.productId);
      if (!p || p.status !== "ACTIVE") continue;
      lines.push({
        id: p.id,
        title: p.title,
        qty: item.qty,
        unitPrice: p.salePriceCents,
        unitShipping: p.shippingCents,
      });
    }
    if (lines.length === 0) redirect("/carrinho");
  }

  const session = await getValidCustomerSession();
  const customer = session
    ? await db.customer.findUnique({ where: { id: session.customerId } })
    : null;

  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  const freight = lines.reduce((a, l) => a + l.unitShipping * l.qty, 0);
  const sandbox = pagbankEnv() !== "production";
  const first = lines[0];

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="loja" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Finalizar compra</h1>

        {sandbox && (
          <p className="mt-3 max-w-2xl rounded bg-amber-500/15 px-4 py-2 text-sm text-amber-200">
            Ambiente de testes do PagBank (sandbox): nenhum valor real é
            cobrado.
          </p>
        )}
        {searchParams.erro && (
          <p className="mt-3 max-w-2xl rounded bg-red-500/15 px-4 py-2 text-sm text-red-200">
            {ERRORS[searchParams.erro] || "Algo deu errado. Tente de novo."}
          </p>
        )}

        <form
          action={createMarketplaceOrder}
          className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"
        >
          <div className="space-y-6">
            <div className="rounded-xl bg-white p-6 text-slate-900 shadow">
              {singleId > 0 && (
                <>
                  <input type="hidden" name="produto" value={first.id} />
                  <input type="hidden" name="qtd" value={first.qty} />
                </>
              )}
              <h2 className="font-semibold text-[#0b1f3a]">Seus dados</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium sm:col-span-2">
                  Nome completo
                  <input name="name" required defaultValue={customer?.name || ""} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  E-mail
                  <input name="email" type="email" required defaultValue={customer?.email || ""} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Telefone/WhatsApp
                  <input name="phone" defaultValue={customer?.phone || ""} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  CPF
                  <input name="taxId" required inputMode="numeric" placeholder="Somente números" className={inputCls} />
                </label>
                {singleId === 0 && (
                  <p className="text-sm text-slate-500 sm:col-span-2">
                    Itens do carrinho: {lines.reduce((a, l) => a + l.qty, 0)}{" "}
                    produto(s). Para mudar quantidades, volte ao{" "}
                    <Link href="/carrinho" className="text-amber-700 underline">
                      carrinho
                    </Link>
                    .
                  </p>
                )}
              </div>

              <h2 className="mt-6 font-semibold text-[#0b1f3a]">Endereço de entrega</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  CEP
                  <input name="zip" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Rua/Avenida
                  <input name="street" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Número
                  <input name="number" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Complemento
                  <input name="extra" className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Bairro
                  <input name="district" className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Cidade
                  <input name="city" required className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  UF
                  <input name="state" required maxLength={2} className={inputCls} placeholder="PE" />
                </label>
                <label className="block text-sm font-medium">
                  Cupom de desconto
                  <input name="coupon" className={`${inputCls} uppercase`} placeholder="Opcional" />
                </label>
              </div>
            </div>

            <div className="rounded-xl bg-white p-6 text-slate-900 shadow">
              <h2 className="font-semibold text-[#0b1f3a]">Pagamento</h2>
              <div className="mt-3 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="radio" name="payMethod" value="PIX" defaultChecked className="h-4 w-4" />
                  Pix (confirmação automática)
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="radio" name="payMethod" value="CREDIT_CARD" className="h-4 w-4" />
                  Cartão de crédito
                </label>
              </div>

              <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2">
                <p className="text-xs text-slate-500 sm:col-span-2">
                  Preencha os dados do cartão somente se escolher cartão de
                  crédito. Os dados vão direto ao PagBank — a loja não guarda
                  número nem código de segurança do cartão.
                </p>
                <label className="block text-sm font-medium sm:col-span-2">
                  Número do cartão
                  <input name="cardNumber" inputMode="numeric" autoComplete="cc-number" placeholder="Somente números" className={inputCls} />
                </label>
                <label className="block text-sm font-medium sm:col-span-2">
                  Nome impresso no cartão
                  <input name="cardHolder" autoComplete="cc-name" className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Validade (mês)
                  <input name="cardExpMonth" inputMode="numeric" placeholder="MM" maxLength={2} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Validade (ano)
                  <input name="cardExpYear" inputMode="numeric" placeholder="AAAA" maxLength={4} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Código de segurança (CVV)
                  <input name="cardCvv" inputMode="numeric" maxLength={4} className={inputCls} />
                </label>
                <label className="block text-sm font-medium">
                  Parcelas
                  <select name="installments" defaultValue="1" className={inputCls}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}x
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          <aside className="h-fit rounded-xl bg-white p-6 text-slate-900 shadow">
            <h2 className="font-semibold text-[#0b1f3a]">Resumo</h2>
            <div className="mt-3 space-y-2 text-sm">
              {lines.map((l) => (
                <div key={l.id} className="flex justify-between gap-3">
                  <span className="text-slate-500">
                    {l.qty} × {l.title}
                  </span>
                  <span>{brl(l.unitPrice * l.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between">
                <span className="text-slate-500">Frete</span>
                <span>
                  {freight > 0 ? (
                    brl(freight)
                  ) : (
                    <span className="font-medium text-green-700">Grátis</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Desconto (cupom)</span>
                <span>calculado ao confirmar</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>Total</span>
                <span>{brl(subtotal + freight)}</span>
              </div>
            </div>
            <button
              type="submit"
              className="mt-5 w-full rounded bg-amber-500 px-4 py-3 font-bold text-[#0b1f3a] hover:bg-amber-400"
            >
              Confirmar e pagar
            </button>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Pagamento processado pelo PagBank. No Pix, geramos o código na
              próxima tela; no cartão, a confirmação é imediata.
            </p>
            {!singleId && (
              <Link href="/carrinho" className="mt-2 block text-sm text-amber-700 underline">
                Voltar ao carrinho
              </Link>
            )}
            {singleId > 0 && (
              <Link href={`/loja/${first.id}`} className="mt-2 block text-sm text-amber-700 underline">
                Voltar ao produto
              </Link>
            )}
          </aside>
        </form>
      </main>
    </div>
  );
}
