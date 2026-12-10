import Link from "next/link";
import { notFound } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import { createMarketplaceOrder } from "@/lib/checkout/actions";
import { getCustomerSession } from "@/lib/customer-auth";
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
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: { produto?: string; qtd?: string; erro?: string };
}) {
  const productId = Number(searchParams.produto);
  if (!productId || Number.isNaN(productId)) notFound();
  const qty = Math.max(1, Number(searchParams.qtd || 1) || 1);
  const product = await db.marketplaceProduct.findUnique({
    where: { id: productId },
  });
  if (!product || product.status !== "ACTIVE") notFound();

  const session = getCustomerSession();
  const customer = session
    ? await db.customer.findUnique({ where: { id: session.customerId } })
    : null;

  const subtotal = product.salePriceCents * qty;
  const sandbox = pagbankEnv() !== "production";

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="loja" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Finalizar compra</h1>

        {sandbox && (
          <p className="mt-3 max-w-2xl rounded bg-amber-500/15 px-4 py-2 text-sm text-amber-200">
            Ambiente de testes do PagBank (sandbox): o Pix gerado é de
            homologação e nenhum valor real é cobrado.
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
          <div className="rounded-xl bg-white p-6 text-slate-900 shadow">
            <input type="hidden" name="produto" value={product.id} />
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
                CPF (para o Pix)
                <input name="taxId" required inputMode="numeric" placeholder="Somente números" className={inputCls} />
              </label>
              <label className="block text-sm font-medium">
                Quantidade
                <input name="qtd" type="number" min={1} max={product.stock ?? 99} defaultValue={qty} className={inputCls} />
              </label>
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

          <aside className="h-fit rounded-xl bg-white p-6 text-slate-900 shadow">
            <h2 className="font-semibold text-[#0b1f3a]">Resumo</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p className="font-medium">{product.title}</p>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {qty} × {brl(product.salePriceCents)}
                </span>
                <span>{brl(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Frete</span>
                <span className="font-medium text-green-700">Grátis</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Desconto (cupom)</span>
                <span>calculado ao confirmar</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>Total</span>
                <span>{brl(subtotal)}</span>
              </div>
            </div>
            <button
              type="submit"
              className="mt-5 w-full rounded bg-amber-500 px-4 py-3 font-bold text-[#0b1f3a] hover:bg-amber-400"
            >
              Gerar Pix e concluir
            </button>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Pagamento processado pelo PagBank. Ao confirmar, geramos o Pix
              com o valor total (já com o desconto do cupom, se houver).
            </p>
            <Link href={`/loja/${product.id}`} className="mt-2 block text-sm text-amber-700 underline">
              Voltar ao produto
            </Link>
          </aside>
        </form>
      </main>
    </div>
  );
}
