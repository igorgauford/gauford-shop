import Link from "next/link";

import SceneHome from "@/components/pages/home/SceneHome";
import HeroCarousel from "@/components/shop/HeroCarousel";
import ProductCarousel from "@/components/shop/ProductCarousel";
import ProductMiniCard, { brl } from "@/components/shop/ProductMiniCard";
import PriceInfo, { StockBadge } from "@/components/shop/PriceInfo";
import SiteFooter from "@/components/shop/SiteFooter";
import {
  getBestSellers,
  getCampaignBanners,
  getFeatured,
  getHeroBanners,
  getNewest,
  getOffers,
  getRecommended,
  getRootCategoriesWithCounts,
  oldPriceOf,
} from "@/lib/shop/queries";

export const dynamic = "force-dynamic";

type SectionProduct = React.ComponentProps<typeof ProductMiniCard>["product"];

function ProductSection({
  title,
  href,
  products,
}: {
  title: string;
  href: string;
  products: SectionProduct[];
}) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto mt-12 max-w-6xl px-4">
      <div className="flex items-end justify-between">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <Link
          href={href}
          className="text-sm font-semibold text-amber-400 hover:underline"
        >
          Ver tudo →
        </Link>
      </div>
      <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
        {products.map((p) => (
          <ProductMiniCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

function LaunchCard({ product }: { product: SectionProduct }) {
  const old = oldPriceOf(product);
  return (
    <Link
      href={`/loja/${product.id}`}
      className="group flex overflow-hidden rounded-xl bg-white text-slate-900 shadow transition-transform hover:-translate-y-0.5"
    >
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.title}
          className="h-full w-32 shrink-0 bg-white object-contain p-2 sm:w-44"
          loading="lazy"
        />
      ) : (
        <div className="flex w-32 shrink-0 items-center justify-center bg-slate-200 text-4xl sm:w-44">
          📦
        </div>
      )}
      <div className="min-w-0 p-4">
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
          Lançamento
        </span>
        {product.categoryRef && (
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {product.categoryRef.name}
            {product.brand ? ` · ${product.brand}` : ""}
          </p>
        )}
        <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug sm:text-base">
          {product.title}
        </p>
        <div className="mt-1">
          <PriceInfo priceCents={product.salePriceCents} oldPriceCents={old} />
        </div>
        <StockBadge stock={product.stock} className="mt-2" />
        <p className="mt-1 text-sm font-semibold text-amber-600 group-hover:underline">
          Ver produto →
        </p>
      </div>
    </Link>
  );
}

const BENEFITS = [
  {
    icon: "💳",
    title: "Pix ou cartão",
    text: "Pague com Pix, cartão de crédito, boleto ou criptomoedas (PagBank, Mercado Pago e NOWPayments), com confirmação automática do pagamento.",
  },
  {
    icon: "🚚",
    title: "Frete grátis",
    text: "Você não paga frete: o custo de entrega já está incluído no preço do produto, sem surpresa no checkout.",
  },
  {
    icon: "📦",
    title: "Rastreio do pedido",
    text: "Acompanhe a situação e o código de rastreio em Meus pedidos, do despacho à entrega.",
  },
  {
    icon: "🛡️",
    title: "Compra protegida",
    text: "Problema com o produto? Reposição, crédito na loja ou reembolso pelo atendimento.",
  },
];

export default async function Home() {
  const [
    heroBanners,
    campaignBanners,
    categories,
    featured,
    offers,
    sellers,
    newest,
  ] = await Promise.all([
    getHeroBanners(),
    getCampaignBanners(),
    getRootCategoriesWithCounts(),
    getFeatured(8),
    getOffers(8),
    getBestSellers(8),
    getNewest(24),
  ]);

  // Categorias populares: so as que tem produto ativo (a secao some se
  // nenhuma tiver). Categorias inativas ja nao vem da consulta.
  const visibleCategories = categories.filter((c) => c.count > 0);

  const launches = newest.slice(0, 4);
  const novidades = newest.slice(4, 12);
  const shownIds = [
    ...featured.map((p) => p.id),
    ...offers.map((p) => p.id),
    ...sellers.map((p) => p.id),
    ...newest.map((p) => p.id),
  ];
  const recommended = await getRecommended(shownIds, 8);

  // Vitrine giratória: ofertas primeiro, depois novidades e destaques,
  // sem repetir produto. Sem produtos ativos, a vitrine não aparece.
  const offerIds = new Set(offers.map((p) => p.id));
  const newestIds = new Set(newest.map((p) => p.id));
  const toCarouselItem = (
    p: (typeof newest)[number],
    badge: string,
    badgeClass: string,
  ) => ({
    id: p.id,
    title: p.title,
    imageUrl: p.imageUrl,
    salePriceCents: p.salePriceCents,
    oldPriceCents: oldPriceOf(p),
    categoryName: p.categoryRef?.name ?? null,
    brand: p.brand,
    badge,
    badgeClass,
  });
  const carouselItems = [
    ...offers.map((p) =>
      toCarouselItem(p, "Oferta", "bg-red-500 text-white"),
    ),
    ...newest
      .filter((p) => !offerIds.has(p.id))
      .map((p) => toCarouselItem(p, "Novo", "bg-emerald-500 text-white")),
    ...featured
      .filter((p) => !offerIds.has(p.id) && !newestIds.has(p.id))
      .map((p) =>
        toCarouselItem(p, "Destaque", "bg-amber-500 text-[#0b1f3a]"),
      ),
  ].slice(0, 12);

  return (
    <div>
      <SceneHome />

      <div className="bg-[#0b1f3a] pb-4 text-white">
        <div className="mx-auto max-w-6xl px-4 pt-8">
          <form action="/loja" method="get" className="flex gap-2">
            <input
              name="q"
              placeholder="O que você procura hoje?"
              className="w-full rounded-lg bg-white/10 px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-[#0b1f3a]"
            >
              Buscar
            </button>
          </form>
        </div>

        {heroBanners.length > 0 && (
          <HeroCarousel
            banners={heroBanners.map((b) => ({
              id: b.id,
              title: b.title,
              subtitle: b.subtitle,
              imageUrl: b.imageUrl,
              linkUrl: b.linkUrl,
            }))}
          />
        )}

        <ProductCarousel items={carouselItems} />

        <ProductSection
          title="⭐ Tesouros em destaque"
          href="/loja?destaques=1"
          products={featured}
        />
        <ProductSection
          title="🏷️ Ofertas especiais"
          href="/loja?ofertas=1"
          products={offers}
        />
        <ProductSection
          title="🔥 Mais vendidos"
          href="/loja?vendidos=1"
          products={sellers}
        />
        <ProductSection
          title="✨ Novidades"
          href="/loja?novidades=1"
          products={novidades}
        />

        {visibleCategories.length > 0 && (
          <section id="categorias" className="mx-auto mt-12 max-w-6xl scroll-mt-6 px-4">
            <h2 className="text-xl font-bold sm:text-2xl">
              🧭 Categorias populares
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCategories.map((c) => (
                <Link
                  key={c.id}
                  href={`/loja?categoria=${c.slug}`}
                  className="flex items-center justify-between rounded-xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10"
                >
                  <span className="flex items-center gap-3">
                    {c.icon && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.icon}
                        alt=""
                        className="h-10 w-10 shrink-0 [image-rendering:pixelated]"
                      />
                    )}
                    <span>
                      <span className="block font-semibold">{c.name}</span>
                      <span className="mt-0.5 block text-sm text-slate-300">
                        {c.count > 0
                          ? `${c.count} produto${c.count === 1 ? "" : "s"}`
                          : "Novidades em breve"}
                      </span>
                    </span>
                  </span>
                  <span className="text-amber-400">→</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <ProductSection
          title="💎 Recomendados para você"
          href="/loja"
          products={recommended}
        />

        {launches.length > 0 && (
          <section className="mx-auto mt-12 max-w-6xl px-4">
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-bold sm:text-2xl">
                🚀 Últimos lançamentos
              </h2>
              <Link
                href="/loja?novidades=1"
                className="text-sm font-semibold text-amber-400 hover:underline"
              >
                Ver tudo →
              </Link>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {launches.map((p) => (
                <LaunchCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {campaignBanners.length > 0 && (
          <section className="mx-auto mt-12 max-w-6xl px-4">
            <h2 className="text-xl font-bold sm:text-2xl">📣 Campanhas</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {campaignBanners.map((b) => {
                const inner = (
                  <>
                    {b.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="h-36 w-full bg-white object-contain p-2"
                        loading="lazy"
                      />
                    ) : null}
                    <div className="p-5">
                      <p className="text-lg font-bold">{b.title}</p>
                      {b.subtitle && (
                        <p className="mt-1 text-sm text-slate-300">
                          {b.subtitle}
                        </p>
                      )}
                    </div>
                  </>
                );
                const cls =
                  "block overflow-hidden rounded-xl bg-gradient-to-br from-[#123058] to-[#0b1f3a] ring-1 ring-white/10 transition-transform hover:-translate-y-0.5";
                return b.linkUrl ? (
                  <Link key={b.id} href={b.linkUrl} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <div key={b.id} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="mx-auto mt-12 max-w-6xl px-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b) => (
              <div key={b.title} className="rounded-xl bg-white/5 p-5">
                <p className="text-2xl">{b.icon}</p>
                <h3 className="mt-2 font-semibold">{b.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{b.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-6xl px-4">
          <div className="flex flex-col gap-5 rounded-xl bg-white/5 p-6 ring-1 ring-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">Precisa de ajuda?</h2>
              <p className="mt-1 max-w-xl text-sm text-slate-300">
                Nosso atendimento responde em dias úteis, normalmente no mesmo
                dia. Abra um chamado com o código do pedido, escreva para{" "}
                <a
                  href="mailto:suporte@gauford.com.br"
                  className="font-semibold text-amber-400 hover:underline"
                >
                  suporte@gauford.com.br
                </a>{" "}
                ou toque em <strong>Chat</strong> no canto da tela — ele
                responde as dúvidas frequentes na hora.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              <Link
                href="/suporte"
                className="rounded-lg bg-amber-500 px-5 py-3 text-center text-sm font-bold text-[#0b1f3a]"
              >
                Abrir chamado no suporte
              </Link>
              <a
                href="mailto:suporte@gauford.com.br"
                className="rounded-lg px-5 py-3 text-center text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/10"
              >
                Enviar e-mail
              </a>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}
