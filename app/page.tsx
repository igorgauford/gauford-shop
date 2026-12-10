import Link from "next/link";

import SceneHome from "@/components/pages/home/SceneHome";
import ProductMiniCard from "@/components/shop/ProductMiniCard";
import SiteFooter from "@/components/shop/SiteFooter";
import { db } from "@/lib/db";
import {
  getBestSellers,
  getFeatured,
  getNewest,
  getOffers,
  getRecommended,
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
    <section className="mx-auto mt-10 max-w-6xl px-4">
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

export default async function Home() {
  const [banners, categories, featured, offers, sellers, newest] =
    await Promise.all([
      db.banner.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      db.category.findMany({
        where: { active: true, parentId: null },
        orderBy: { name: "asc" },
      }),
      getFeatured(8),
      getOffers(8),
      getBestSellers(8),
      getNewest(8),
    ]);
  const shownIds = [
    ...featured.map((p) => p.id),
    ...offers.map((p) => p.id),
    ...sellers.map((p) => p.id),
    ...newest.map((p) => p.id),
  ];
  const recommended = await getRecommended(shownIds, 8);
  const hasProducts = shownIds.length > 0;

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

          {categories.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/loja?categoria=${c.slug}`}
                  className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium transition-colors hover:bg-white/20"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {banners.length > 0 && (
          <div className="mx-auto mt-8 grid max-w-6xl gap-4 px-4 md:grid-cols-2">
            {banners.map((b) => {
              const inner = (
                <>
                  {b.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      className="h-36 w-full object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <div className="p-5">
                    <p className="text-lg font-bold">{b.title}</p>
                    {b.subtitle && (
                      <p className="mt-1 text-sm text-slate-300">{b.subtitle}</p>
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
        )}

        <div className="mx-auto mt-10 grid max-w-6xl gap-4 px-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white/5 p-5">
            <p className="text-2xl">⚡</p>
            <h3 className="mt-2 font-semibold">Confirmação automática</h3>
            <p className="mt-1 text-sm text-slate-300">
              Pagou no Pix, o PagBank confirma e o pedido entra em
              processamento na hora.
            </p>
          </div>
          <div className="rounded-xl bg-white/5 p-5">
            <p className="text-2xl">📦</p>
            <h3 className="mt-2 font-semibold">Rastreio do pedido</h3>
            <p className="mt-1 text-sm text-slate-300">
              Acompanhe a situação e o código de rastreio em Meus pedidos.
            </p>
          </div>
          <div className="rounded-xl bg-white/5 p-5">
            <p className="text-2xl">🛡️</p>
            <h3 className="mt-2 font-semibold">Compra protegida</h3>
            <p className="mt-1 text-sm text-slate-300">
              Problema com o produto? Reposição, crédito ou reembolso pelo
              atendimento.
            </p>
          </div>
        </div>

        {!hasProducts && (
          <p className="mx-auto mt-10 max-w-6xl rounded-xl bg-white/5 px-6 py-5 text-slate-300 mx-4 xl:mx-auto">
            O catálogo está sendo montado — novos produtos chegando. Enquanto
            isso, conheça a página de{" "}
            <Link href="/coins" className="text-amber-400 underline">
              Kakele Coins
            </Link>
            .
          </p>
        )}

        <ProductSection title="⭐ Tesouros em destaque" href="/loja?destaques=1" products={featured} />
        <ProductSection title="🏷️ Ofertas" href="/loja?ofertas=1" products={offers} />
        <ProductSection title="🔥 Mais vendidos" href="/loja?vendidos=1" products={sellers} />
        <ProductSection title="✨ Novidades" href="/loja?novidades=1" products={newest} />
        <ProductSection title="💎 Recomendados para você" href="/loja" products={recommended} />
      </div>

      <SiteFooter />
    </div>
  );
}
