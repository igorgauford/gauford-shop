import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { createMarketplaceOrder } from "@/lib/checkout/actions";
import {
  PIX_DISCOUNT_PERCENT,
  pixDiscountCents,
} from "@/lib/checkout/pix-discount";
import { parseColors, parseVariants, readCart } from "@/lib/cart";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { pagbankEnv } from "@/lib/payment/pagbank";
import { nupayEnabled } from "@/lib/payment/nupay";
import { nowpaymentsEnabled } from "@/lib/payment/nowpayments";
import { mercadopagoEnabled } from "@/lib/payment/mercadopago";
import CheckoutDelivery from "@/components/checkout/CheckoutDelivery";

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
  nupay: "Não foi possível pagar com o NuPay agora (sem elegibilidade, sem saldo/limite no Nubank ou serviço indisponível). Escolha outra forma de pagamento.",
  cripto: "Não foi possível gerar a cobrança em criptomoedas agora. Tente novamente em instantes ou escolha outra forma de pagamento.",
  mercadopago: "Não foi possível gerar a cobrança no Mercado Pago agora. Tente novamente em instantes ou escolha outra forma de pagamento.",
  endereco: "Escolha um endereço de entrega cadastrado para continuar.",
  tamanho: "Escolha o tamanho do produto para continuar.",
  cor: "Escolha a cor do produto para continuar.",
};

type Line = {
  id: number;
  title: string;
  qty: number;
  unitPrice: number;
  unitShipping: number;
  variant?: string;
  color?: string;
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: {
    produto?: string;
    qtd?: string;
    erro?: string;
    variant?: string;
    color?: string;
  };
}) {
  const singleId = Number(searchParams.produto || 0);
  let lines: Line[] = [];
  let deliveryItems: { dispatchDays: number; originUf: string }[] = [];
  // Compra direta (buy-now) de produto com tamanhos: a variante só é
  // aceita se for uma das cadastradas; sem variante válida, o checkout
  // mostra o seletor de tamanho em vez de seguir sem tamanho.
  let singleSizes: string[] = [];
  let singleVariant: string | undefined;
  // O mesmo vale para a cor: sem cor válida, o checkout mostra o
  // seletor de cor em vez de seguir sem cor.
  let singleColors: string[] = [];
  let singleColor: string | undefined;

  if (singleId) {
    const product = await db.marketplaceProduct.findUnique({
      where: { id: singleId },
      include: {
        supplier: { select: { dispatchDays: true, originUf: true } },
      },
    });
    if (!product || product.status !== "ACTIVE") notFound();
    const qty = Math.max(1, Number(searchParams.qtd || 1) || 1);
    singleSizes = parseVariants(product!.variants);
    const rawVariant = (searchParams.variant || "").trim();
    if (singleSizes.length > 0 && singleSizes.includes(rawVariant)) {
      singleVariant = rawVariant;
    }
    singleColors = parseColors(product!.colors);
    const rawColor = (searchParams.color || "").trim();
    if (singleColors.length > 0 && singleColors.includes(rawColor)) {
      singleColor = rawColor;
    }
    lines = [
      {
        id: product.id,
        title: `${product.title}${
          singleVariant ? ` — Tamanho: ${singleVariant}` : ""
        }${singleColor ? ` — Cor: ${singleColor}` : ""}`,
        qty,
        unitPrice: product.salePriceCents,
        unitShipping: product.shippingCents,
        ...(singleVariant ? { variant: singleVariant } : {}),
        ...(singleColor ? { color: singleColor } : {}),
      },
    ];
    deliveryItems = [
      {
        dispatchDays: product.supplier?.dispatchDays ?? 2,
        originUf: product.supplier?.originUf ?? "SP",
      },
    ];
  } else {
    const cart = readCart();
    if (cart.length === 0) redirect("/loja");
    const products = await db.marketplaceProduct.findMany({
      where: { id: { in: cart.map((i) => i.productId) } },
      include: {
        supplier: { select: { dispatchDays: true, originUf: true } },
      },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    for (const item of cart) {
      const p = byId.get(item.productId);
      if (!p || p.status !== "ACTIVE") continue;
      deliveryItems.push({
        dispatchDays: p.supplier?.dispatchDays ?? 2,
        originUf: p.supplier?.originUf ?? "SP",
      });
      lines.push({
        id: p.id,
        title: `${p.title}${item.variant ? ` — Tamanho: ${item.variant}` : ""}${
          item.color ? ` — Cor: ${item.color}` : ""
        }`,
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
  const addresses = customer
    ? await db.customerAddress.findMany({
        where: { customerId: customer.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      })
    : [];
  const profileComplete = Boolean(
    customer?.cpfHmac && customer?.phone && customer?.secretAnswerHash,
  );

  // Portão da compra: sem conta, com cadastro incompleto ou sem
  // endereço salvo, a compra NÃO chega ao pagamento.
  if (!customer || !profileComplete || addresses.length === 0) {
    return (
      <div className="min-h-screen bg-[#0b1f3a] text-white">
        <ShopHeader active="loja" />
        <main className="mx-auto max-w-6xl px-4 pb-16">
          <h1 className="mt-4 text-3xl font-bold">Finalizar compra</h1>
          <div className="mt-6 max-w-md rounded-xl bg-white p-6 text-slate-900 shadow">
            {!customer ? (
              <>
                <h2 className="font-bold text-[#0b1f3a]">Entre na sua conta para comprar</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Para finalizar a compra é preciso ter uma conta com o
                  cadastro completo (CPF, nascimento, celular e pergunta
                  secreta) e um endereço de entrega salvo. Assim seu pedido
                  fica protegido e você acompanha a entrega em Meus pedidos.
                </p>
                <Link href="/minha-conta" className="mt-4 inline-block rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]">
                  Entrar ou criar minha conta
                </Link>
              </>
            ) : !profileComplete ? (
              <>
                <h2 className="font-bold text-[#0b1f3a]">Complete seu cadastro</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Faltam dados de segurança na sua conta (CPF, data de
                  nascimento, celular ou pergunta secreta). Complete na
                  Minha Conta para liberar a compra — leva um minutinho.
                </p>
                <Link href="/minha-conta" className="mt-4 inline-block rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]">
                  Completar meu cadastro
                </Link>
              </>
            ) : (
              <>
                <h2 className="font-bold text-[#0b1f3a]">Cadastre um endereço de entrega</h2>
                <p className="mt-2 text-sm text-slate-600">
                  A compra só é finalizada com um endereço de entrega salvo
                  na sua conta — é ele que vai no pedido e no rastreio.
                </p>
                <Link href="/minha-conta/enderecos" className="mt-4 inline-block rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]">
                  Cadastrar meu endereço
                </Link>
              </>
            )}
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  const freight = lines.reduce((a, l) => a + l.unitShipping * l.qty, 0);
  const pixDiscount = pixDiscountCents(subtotal);
  const pixTotal = subtotal - pixDiscount + freight;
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
                  {singleVariant && (
                    <input type="hidden" name="variant" value={singleVariant} />
                  )}
                  {singleSizes.length > 0 && !singleVariant && (
                    <fieldset className="mb-4">
                      <legend className="text-sm font-medium">Tamanho</legend>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {singleSizes.map((size) => (
                          <label key={size} className="cursor-pointer">
                            <input
                              type="radio"
                              name="variant"
                              value={size}
                              required
                              className="peer sr-only"
                            />
                            <span className="inline-block rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 peer-checked:border-[#0b1f3a] peer-checked:bg-[#0b1f3a] peer-checked:text-white">
                              {size}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {singleColor && (
                    <input type="hidden" name="color" value={singleColor} />
                  )}
                  {singleColors.length > 0 && !singleColor && (
                    <fieldset className="mb-4">
                      <legend className="text-sm font-medium">Cor</legend>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {singleColors.map((color) => (
                          <label key={color} className="cursor-pointer">
                            <input
                              type="radio"
                              name="color"
                              value={color}
                              required
                              className="peer sr-only"
                            />
                            <span className="inline-block rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 peer-checked:border-[#0b1f3a] peer-checked:bg-[#0b1f3a] peer-checked:text-white">
                              {color}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </>
              )}
              <h2 className="font-semibold text-[#0b1f3a]">Seus dados (da sua conta)</h2>
              <dl className="mt-3 space-y-1 text-sm">
                <div className="flex gap-2"><dt className="font-medium text-slate-500">Nome:</dt><dd>{customer.name}</dd></div>
                <div className="flex gap-2"><dt className="font-medium text-slate-500">E-mail:</dt><dd>{customer.email}</dd></div>
                <div className="flex gap-2"><dt className="font-medium text-slate-500">Telefone:</dt><dd>{customer.phone}</dd></div>
                <div className="flex gap-2"><dt className="font-medium text-slate-500">CPF:</dt><dd>o do seu cadastro (usado no pagamento)</dd></div>
              </dl>
              {singleId === 0 && (
                <p className="mt-3 text-sm text-slate-500">
                  Itens do carrinho: {lines.reduce((a, l) => a + l.qty, 0)}{" "}
                  produto(s). Para mudar quantidades, volte ao{" "}
                  <Link href="/carrinho" className="text-amber-700 underline">
                    carrinho
                  </Link>
                  .
                </p>
              )}

              <h2 className="mt-6 font-semibold text-[#0b1f3a]">Endereço de entrega</h2>
              <div className="mt-3 space-y-3">
                {addresses.map((a) => (
                  <label key={a.id} className="flex cursor-pointer gap-3 rounded border border-slate-300 p-3 text-sm has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50">
                    <input type="radio" name="addressId" value={a.id} defaultChecked={a.isDefault} required className="mt-1 h-4 w-4" />
                    <span>
                      <span className="font-semibold text-[#0b1f3a]">{a.label}</span>
                      {a.isDefault && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">padrão</span>}
                      <br />
                      {a.recipientName} · {a.phone}
                      <br />
                      {a.street}, {a.number}{a.extra ? ` — ${a.extra}` : ""}{a.district ? ` · ${a.district}` : ""}
                      <br />
                      {a.city}/{a.state} · CEP {a.zip}
                    </span>
                  </label>
                ))}
                <p className="text-sm">
                  <Link href="/minha-conta/enderecos" className="text-amber-700 underline">
                    Cadastrar outro endereço
                  </Link>
                </p>
                <CheckoutDelivery
                  addresses={addresses.map((a) => ({
                    id: a.id,
                    zip: a.zip,
                    isDefault: a.isDefault,
                  }))}
                  items={deliveryItems}
                />
                <label className="block max-w-xs text-sm font-medium">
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
                  Pix (confirmação automática) — {PIX_DISCOUNT_PERCENT}% de desconto
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="radio" name="payMethod" value="CREDIT_CARD" className="h-4 w-4" />
                  Cartão de crédito
                </label>
                {nupayEnabled() && (
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="radio" name="payMethod" value="NUPAY" className="h-4 w-4" />
                    NuPay — Pague com Nubank
                  </label>
                )}
                {nupayEnabled() && (
                  <p className="text-xs text-slate-500">
                    Com o NuPay, você é redirecionado ao app do Nubank para
                    aprovar a compra com saldo ou crédito. O pedido só é
                    confirmado depois da aprovação.
                  </p>
                )}
                {nowpaymentsEnabled() && (
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="radio" name="payMethod" value="CRYPTO" className="h-4 w-4" />
                    Criptomoedas — Bitcoin, USDT, USDC e outras
                  </label>
                )}
                {nowpaymentsEnabled() && (
                  <p className="text-xs text-slate-500">
                    Você é redirecionado à NOWPayments, escolhe a moeda e
                    paga da sua carteira ou exchange. A confirmação leva
                    alguns minutos (tempo da rede) e o pedido só é
                    confirmado depois que o pagamento é concluído.
                  </p>
                )}
                {mercadopagoEnabled() && (
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="radio" name="payMethod" value="MERCADOPAGO" className="h-4 w-4" />
                    Mercado Pago — Pix, cartão ou boleto
                  </label>
                )}
                {mercadopagoEnabled() && (
                  <p className="text-xs text-slate-500">
                    Você é redirecionado ao Mercado Pago e paga com Pix,
                    cartão de crédito ou boleto no ambiente deles. O pedido
                    só é confirmado depois que o pagamento é aprovado.
                  </p>
                )}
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
              {lines.map((l, idx) => (
                <div key={`${l.id}-${idx}`} className="flex justify-between gap-3">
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
              <div className="flex justify-between text-green-700">
                <span>Desconto no Pix ({PIX_DISCOUNT_PERCENT}%)</span>
                <span>−{brl(pixDiscount)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>Total no cartão</span>
                <span>{brl(subtotal + freight)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-green-700">
                <span>Total no Pix</span>
                <span>{brl(pixTotal)}</span>
              </div>
              <p className="text-xs text-slate-400">
                Pagando com Pix, o desconto de {PIX_DISCOUNT_PERCENT}% sai
                sobre o valor dos produtos. Com cupom, ele é calculado sobre
                o valor já com o cupom aplicado.
              </p>
            </div>
            <button
              type="submit"
              className="mt-5 w-full rounded bg-amber-500 px-4 py-3 font-bold text-[#0b1f3a] hover:bg-amber-400"
            >
              Confirmar e pagar
            </button>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Pagamento processado pelos gateways oficiais PagBank, Mercado
              Pago e NOWPayments. No Pix, geramos o código na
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
      <SiteFooter />
    </div>
  );
}
