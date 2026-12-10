import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function ProductPage({
  params,
}: {
  params: { id: string };
}) {
  const product = await db.marketplaceProduct.findUnique({
    where: { id: Number(params.id) },
    include: { categoryRef: true },
  });
  if (!product || product.status !== "ACTIVE") notFound();

  const outOfStock = product.stock != null && product.stock <= 0;

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
        <Link href="/" className="font-bold tracking-wide">
          GAUFORD <span className="text-amber-400">SHOP</span>
        </Link>
        <nav className="ml-auto flex gap-4 text-sm">
          <Link href="/loja" className="text-slate-300 hover:text-white">
            Loja
          </Link>
          <Link href="/coins" className="text-slate-300 hover:text-white">
            Coins
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link href="/loja" className="text-sm text-amber-400 hover:underline">
          ← Voltar para a loja
        </Link>

        <div className="mt-4 grid gap-6 rounded-xl bg-white p-5 text-slate-900 shadow md:grid-cols-2">
          <div>
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt={product.title}
                className="w-full rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-64 w-full items-center justify-center rounded-lg bg-slate-200 text-6xl">
                📦
              </div>
            )}
          </div>
          <div>
            {product.categoryRef && (
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {product.categoryRef.name}
              </p>
            )}
            <h1 className="mt-1 text-2xl font-bold leading-tight">
              {product.title}
            </h1>
            <p className="mt-3 text-3xl font-bold text-[#0b1f3a]">
              {brl(product.salePriceCents)}
            </p>
            {product.estimatedDays != null && (
              <p className="mt-1 text-sm text-slate-500">
                Entrega estimada: {product.estimatedDays} dia(s) após a
                confirmação do pagamento
              </p>
            )}
            {product.stock != null && (
              <p className="mt-1 text-sm text-slate-500">
                {outOfStock
                  ? "Produto sem estoque no momento."
                  : `Estoque disponível: ${product.stock}`}
              </p>
            )}
            {product.description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>
            )}

            {outOfStock ? (
              <p className="mt-6 rounded bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                Sem estoque no momento.
              </p>
            ) : (
              <form action="/checkout" method="get" className="mt-6 flex items-end gap-3">
                <input type="hidden" name="produto" value={product.id} />
                <label className="block text-sm font-medium">
                  Quantidade
                  <input
                    type="number"
                    name="qtd"
                    min={1}
                    max={product.stock ?? 99}
                    defaultValue={1}
                    className="mt-1 w-24 rounded border border-slate-300 px-3 py-2"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded bg-amber-500 px-6 py-2.5 font-bold text-[#0b1f3a] hover:bg-amber-400"
                >
                  Comprar
                </button>
              </form>
            )}
            <p className="mt-3 text-xs text-slate-400">
              Pagamento via PagBank (Pix). Você recebe o código de rastreio
              assim que o pedido for despachado.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
