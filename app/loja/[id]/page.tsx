import Link from "next/link";
import { notFound } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import ProductGallery from "@/components/shop/ProductGallery";
import OptionImageSync from "@/components/shop/OptionImageSync";
import ProductMiniCard, { brl } from "@/components/shop/ProductMiniCard";
import SiteFooter from "@/components/shop/SiteFooter";
import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { createReview, toggleFavorite } from "@/lib/shop/actions";
import { addToCart } from "@/lib/cart/actions";
import { parseColors, parseOptionImages, parseVariants } from "@/lib/cart";
import PriceInfo, { StockBadge } from "@/components/shop/PriceInfo";
import DeliveryEstimator from "@/components/shop/DeliveryEstimator";
import { oldPriceOf } from "@/lib/shop/queries";
import { sanitizeDescription } from "@/lib/marketing/feed-cleanup";

export const dynamic = "force-dynamic";

function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="text-amber-500" aria-label={`${value} de 5`}>
      {"★".repeat(full)}
      <span className="text-slate-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export default async function ProductPage({
  params,
}: {
  params: { id: string };
}) {
  const product = await db.marketplaceProduct.findUnique({
    where: { id: Number(params.id) },
    include: {
      categoryRef: true,
      images: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { approved: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!product || product.status !== "ACTIVE") notFound();

  const outOfStock = product.stock != null && product.stock <= 0;
  const gallery = [
    ...(product.imageUrl ? [product.imageUrl] : []),
    ...product.images.map((i) => i.url),
  ].filter((url, idx, arr) => arr.indexOf(url) === idx);

  const specs =
    product.specs && typeof product.specs === "object"
      ? (product.specs as Record<string, string>)
      : null;

  const sizes = parseVariants(product.variants);
  const colors = parseColors(product.colors);
  const optionImages = parseOptionImages(product.optionImages);
  const optionImageUrls = [
    ...Object.values(optionImages.variants),
    ...Object.values(optionImages.colors),
  ];

  type ExternalProof = {
    source?: string;
    seller?: string;
    rating?: number;
    ratingsCount?: number;
    sold?: number;
    fetchedAt?: string;
    reviews?: {
      author: string;
      stars: number;
      date?: string;
      comment: string;
    }[];
  };
  const proof =
    product.externalProof && typeof product.externalProof === "object"
      ? (product.externalProof as ExternalProof)
      : null;

  const reviewCount = product.reviews.length;
  const reviewAvg =
    reviewCount > 0
      ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount
      : 0;

  const session = getCustomerSession();
  const isFavorite = session
    ? !!(await db.favorite.findUnique({
        where: {
          customerId_productId: {
            customerId: session.customerId,
            productId: product.id,
          },
        },
      }))
    : false;

  const related = product.categoryId
    ? await db.marketplaceProduct.findMany({
        where: {
          status: "ACTIVE",
          categoryId: product.categoryId,
          id: { not: product.id },
        },
        orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
        take: 4,
        // So os campos do card (cota do Neon, 2026-12-18).
        select: {
          id: true,
          title: true,
          imageUrl: true,
          salePriceCents: true,
          estimatedDays: true,
          stock: true,
          brand: true,
          categoryRef: { select: { name: true } },
          priceHistory: {
            orderBy: { createdAt: "desc" },
            take: 2,
            select: { salePriceCents: true },
          },
        },
      })
    : [];

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active={product.categoryRef?.slug === "games" ? "games" : "loja"} />

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <Link href="/loja" className="text-sm text-amber-400 hover:underline">
          ← Voltar para a loja
        </Link>

        <div className="mt-4 grid gap-6 rounded-xl bg-white p-5 text-slate-900 shadow md:grid-cols-2">
          <div>
            <ProductGallery
              images={gallery}
              title={product.title}
              videoUrl={product.videoUrl}
              extraImages={optionImageUrls}
            />
            {optionImageUrls.length > 0 && (
              <OptionImageSync
                variants={optionImages.variants}
                colors={optionImages.colors}
              />
            )}
          </div>

          <div>
            {product.categoryRef && (
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {product.categoryRef.name}
                {product.brand ? ` · ${product.brand}` : ""}
              </p>
            )}
            <h1 className="mt-1 text-2xl font-bold leading-tight">
              {product.title}
            </h1>
            {reviewCount > 0 && (
              <p className="mt-1 text-sm">
                <Stars value={reviewAvg} />{" "}
                <span className="text-slate-500">
                  {reviewAvg.toFixed(1)} ({reviewCount} avaliação(ões))
                </span>
              </p>
            )}
            <div className="mt-3">
              <PriceInfo
                size="page"
                priceCents={product.salePriceCents}
                oldPriceCents={oldPriceOf(product)}
              />
            </div>
            {proof?.rating != null && (
              <p className="mt-1 text-sm text-slate-500">
                <span className="text-amber-500">★</span>{" "}
                {proof.rating.toLocaleString("pt-BR", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                {proof.ratingsCount != null && (
                  <> · {proof.ratingsCount} avaliações de compradores</>
                )}
              </p>
            )}
            <DeliveryEstimator productId={product.id} />
            {product.stock != null &&
              (outOfStock ? (
                <p className="mt-1 text-sm text-slate-500">
                  Produto sem estoque no momento.
                </p>
              ) : product.stock > 99 ? (
                <p className="mt-1 text-sm text-slate-500">
                  Estoque disponível: {product.stock}
                </p>
              ) : (
                <StockBadge stock={product.stock} className="mt-2" />
              ))}
            {product.description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {sanitizeDescription(product.description)}
              </p>
            )}

            {outOfStock ? (
              <p className="mt-6 rounded bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                Sem estoque no momento.
              </p>
            ) : (
              // Formulário único: o tamanho e a cor escolhidos valem tanto
              // para o "Comprar" (GET /checkout?produto&qtd&variant&color)
              // quanto para o "Adicionar ao carrinho" (formAction).
              <form action="/checkout" method="get" className="mt-6">
                <input type="hidden" name="produto" value={product.id} />
                <input type="hidden" name="productId" value={product.id} />
                <input type="hidden" name="qty" value={1} />
                {sizes.length > 0 && (
                  <fieldset className="mb-3">
                    <legend className="text-sm font-medium">
                      {product.variantName || "Tamanho"}
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sizes.map((size, idx) => (
                        <label key={size} className="cursor-pointer">
                          <input
                            type="radio"
                            name="variant"
                            value={size}
                            required
                            defaultChecked={idx === 0}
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
                {colors.length > 0 && (
                  <fieldset className="mb-3">
                    <legend className="text-sm font-medium">Cor</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {colors.map((color, idx) => (
                        <label key={color} className="cursor-pointer">
                          <input
                            type="radio"
                            name="color"
                            value={color}
                            required
                            defaultChecked={idx === 0}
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
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block text-sm font-medium">
                    Quantidade
                    <input
                      type="number"
                      name="qtd"
                      min={1}
                      max={product.stock ?? 99}
                      defaultValue={1}
                      className="mt-1 w-24 rounded-lg border-2 border-[#0b1f3a] bg-[#0b1f3a] px-3 py-2.5 text-center font-bold text-white caret-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500 px-6 py-2.5 font-bold text-[#0b1f3a] shadow hover:bg-amber-400"
                  >
                    Comprar
                  </button>
                </div>
                <button
                  type="submit"
                  formAction={addToCart}
                  className="mt-3 flex items-center gap-2 rounded-lg bg-[#0b1f3a] px-6 py-3 font-bold text-white shadow ring-1 ring-white/10 transition hover:bg-[#123058] hover:ring-amber-400/60"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/kakele/menu2/carrinho.png"
                    alt=""
                    className="h-6 w-6 [image-rendering:pixelated]"
                  />
                  Adicionar ao carrinho
                </button>
              </form>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <form action={toggleFavorite}>
                <input type="hidden" name="productId" value={product.id} />
                <button
                  type="submit"
                  className={`rounded px-4 py-2 text-sm font-semibold ${
                    isFavorite
                      ? "bg-red-100 text-red-700 hover:bg-red-200"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {isFavorite ? "❤️ Nos favoritos" : "🤍 Favoritar"}
                </button>
              </form>
              <Link
                href={`/comparar?ids=${product.id}`}
                className="rounded bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                ⚖️ Comparar
              </Link>
            </div>
            {!session && (
              <p className="mt-2 text-xs text-slate-400">
                Entre na sua conta para salvar nos favoritos.
              </p>
            )}
            <p className="mt-3 text-xs text-slate-400">
              Pagamento via PagBank, Mercado Pago ou NOWPayments (Pix, cartão,
              boleto ou criptomoedas). Você recebe o
              código de rastreio assim que o pedido for despachado.
            </p>
          </div>
        </div>

        {specs && Object.keys(specs).length > 0 && (
          <section className="mt-6 rounded-xl bg-white p-5 text-slate-900 shadow">
            <h2 className="text-lg font-bold">Especificações</h2>
            <dl className="mt-3 divide-y divide-slate-100">
              {Object.entries(specs).map(([k, v]) => (
                <div key={k} className="flex gap-4 py-2 text-sm">
                  <dt className="w-44 shrink-0 font-medium text-slate-500">
                    {k}
                  </dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {proof && (
          <section className="mt-6 rounded-xl bg-white p-5 text-slate-900 shadow">
            <h2 className="text-lg font-bold">
              Quem já comprou, aprovou
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {proof.rating != null && (
                <>
                  Nota{" "}
                  {proof.rating.toLocaleString("pt-BR", {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  de 5
                </>
              )}
              {proof.ratingsCount != null && (
                <> em {proof.ratingsCount} avaliações</>
              )}
              {proof.sold != null && <> · {proof.sold} vendidos</>}. Comentários
              reais de quem comprou este produto na loja do nosso fornecedor
              parceiro — é de lá que o seu pedido é enviado, com o mesmo
              cuidado na embalagem e no envio
              {proof.fetchedAt && <> · coletados em {proof.fetchedAt}</>}.
            </p>
            {proof.reviews && proof.reviews.length > 0 && (
              <ul className="mt-3 space-y-4">
                {proof.reviews.map((r, i) => (
                  <li key={i} className="border-b border-slate-100 pb-3">
                    <p className="text-sm">
                      <Stars value={r.stars} />{" "}
                      <span className="font-semibold">{r.author}</span>{" "}
                      {r.date && (
                        <span className="text-xs text-slate-400">{r.date}</span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section
          id="avaliacoes"
          className="mt-6 rounded-xl bg-white p-5 text-slate-900 shadow"
        >
          <h2 className="text-lg font-bold">Avaliações</h2>
          {reviewCount === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              Ainda não há avaliações para este produto. Seja o primeiro!
            </p>
          ) : (
            <ul className="mt-3 space-y-4">
              {product.reviews.map((r) => (
                <li key={r.id} className="border-b border-slate-100 pb-3">
                  <p className="text-sm">
                    <Stars value={r.rating} />{" "}
                    <span className="font-semibold">{r.authorName}</span>{" "}
                    <span className="text-xs text-slate-400">
                      {r.createdAt.toLocaleDateString("pt-BR")}
                    </span>
                  </p>
                  {r.comment && (
                    <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <form action={createReview} className="mt-5 grid gap-3 sm:max-w-md">
            <input type="hidden" name="productId" value={product.id} />
            <h3 className="font-semibold">Deixe sua avaliação</h3>
            {!session && (
              <label className="block text-sm font-medium">
                Seu nome
                <input
                  name="authorName"
                  required
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                />
              </label>
            )}
            <label className="block text-sm font-medium">
              Nota
              <select
                name="rating"
                required
                defaultValue="5"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              >
                <option value="5">5 — Excelente</option>
                <option value="4">4 — Bom</option>
                <option value="3">3 — Regular</option>
                <option value="2">2 — Ruim</option>
                <option value="1">1 — Péssimo</option>
              </select>
            </label>
            <label className="block text-sm font-medium">
              Comentário (opcional)
              <textarea
                name="comment"
                rows={3}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              className="w-fit rounded bg-[#0b1f3a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#123058]"
            >
              Enviar avaliação
            </button>
          </form>
        </section>

        {related.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-bold">Produtos relacionados</h2>
            <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
              {related.map((p) => (
                <ProductMiniCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
