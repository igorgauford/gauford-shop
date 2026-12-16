import Link from "next/link";

import CartPrune from "@/components/shop/CartPrune";
import ShopHeader from "@/components/shop/ShopHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { brl } from "@/components/shop/ProductMiniCard";
import { readCart } from "@/lib/cart";
import {
  PIX_DISCOUNT_PERCENT,
  pixDiscountCents,
} from "@/lib/checkout/pix-discount";
import { removeCartItem, updateCartQty } from "@/lib/cart/actions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const items = readCart();
  const products = items.length
    ? await db.marketplaceProduct.findMany({
        where: { id: { in: items.map((i) => i.productId) } },
      })
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = items
    .map((i) => ({ item: i, product: byId.get(i.productId) }))
    .filter((l) => l.product && l.product.status === "ACTIVE");

  const subtotal = lines.reduce(
    (acc, l) => acc + l.product!.salePriceCents * l.item.qty,
    0,
  );
  const freight = lines.reduce(
    (acc, l) => acc + l.product!.shippingCents * l.item.qty,
    0,
  );
  const total = subtotal + freight;

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader />
      {items.length > lines.length && <CartPrune />}
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Seu carrinho</h1>

        {lines.length === 0 ? (
          <p className="mt-10 rounded-xl bg-white/5 p-6 text-slate-300">
            Seu carrinho está vazio. Veja os produtos na{" "}
            <Link href="/loja" className="text-amber-400 underline">
              loja
            </Link>{" "}
            e toque no botão de adicionar ao carrinho.
          </p>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-3">
              {lines.map(({ item, product }) => (
                <div
                  key={`${item.productId}-${item.variant ?? ""}-${item.color ?? ""}`}
                  className="flex gap-4 rounded-xl bg-white p-4 text-slate-900 shadow"
                >
                  {product!.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product!.imageUrl}
                      alt={product!.title}
                      className="h-20 w-20 shrink-0 rounded-lg bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-3xl">
                      📦
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/loja/${product!.id}`}
                      className="line-clamp-2 font-medium leading-snug hover:underline"
                    >
                      {product!.title}
                    </Link>
                    {item.variant && (
                      <p className="mt-0.5 text-sm font-medium text-slate-600">
                        Tamanho: {item.variant}
                      </p>
                    )}
                    {item.color && (
                      <p className="mt-0.5 text-sm font-medium text-slate-600">
                        Cor: {item.color}
                      </p>
                    )}
                    <p className="mt-0.5 text-sm text-slate-500">
                      {brl(product!.salePriceCents)} cada
                      {product!.shippingCents > 0
                        ? ` · frete ${brl(product!.shippingCents)}/un.`
                        : " · frete grátis"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <form
                        action={updateCartQty}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="hidden"
                          name="productId"
                          value={item.productId}
                        />
                        {item.variant && (
                          <input
                            type="hidden"
                            name="variant"
                            value={item.variant}
                          />
                        )}
                        {item.color && (
                          <input
                            type="hidden"
                            name="color"
                            value={item.color}
                          />
                        )}
                        <input
                          type="number"
                          name="qty"
                          min={0}
                          max={product!.stock ?? 99}
                          defaultValue={item.qty}
                          className="w-20 rounded-lg border-2 border-[#0b1f3a] bg-[#0b1f3a] px-2 py-2 text-center text-sm font-bold text-white caret-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          Atualizar
                        </button>
                      </form>
                      <form action={removeCartItem}>
                        <input
                          type="hidden"
                          name="productId"
                          value={item.productId}
                        />
                        {item.variant && (
                          <input
                            type="hidden"
                            name="variant"
                            value={item.variant}
                          />
                        )}
                        {item.color && (
                          <input
                            type="hidden"
                            name="color"
                            value={item.color}
                          />
                        )}
                        <button
                          type="submit"
                          className="text-sm font-semibold text-red-600 hover:underline"
                        >
                          Remover
                        </button>
                      </form>
                      <p className="ml-auto font-bold">
                        {brl(
                          (product!.salePriceCents + product!.shippingCents) *
                            item.qty,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              <Link
                href="/loja"
                className="inline-block text-sm text-amber-400 hover:underline"
              >
                ← Continuar comprando
              </Link>
            </div>

            <aside className="h-fit rounded-xl bg-white p-6 text-slate-900 shadow">
              <h2 className="font-semibold text-[#0b1f3a]">Resumo</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Produtos</span>
                  <span>{brl(subtotal)}</span>
                </div>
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
                  <span className="text-slate-500">Cupom</span>
                  <span>aplicado no checkout</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-bold">
                  <span>Total</span>
                  <span>{brl(total)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-green-700">
                  <span>Total no Pix (−{PIX_DISCOUNT_PERCENT}%)</span>
                  <span>{brl(total - pixDiscountCents(subtotal))}</span>
                </div>
              </div>
              <Link
                href="/checkout"
                className="mt-5 block rounded bg-amber-500 px-4 py-3 text-center font-bold text-[#0b1f3a] hover:bg-amber-400"
              >
                Finalizar compra
              </Link>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Pagamento via PagBank, Mercado Pago ou NOWPayments: Pix (com{" "}
                {PIX_DISCOUNT_PERCENT}% de desconto), cartão de crédito, boleto
                ou criptomoedas.
              </p>
            </aside>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
