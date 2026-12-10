import Link from "next/link";
import { redirect } from "next/navigation";

import ShopHeader from "@/components/shop/ShopHeader";
import ProductMiniCard from "@/components/shop/ProductMiniCard";
import SiteFooter from "@/components/shop/SiteFooter";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { toggleFavorite } from "@/lib/shop/actions";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const session = await getValidCustomerSession();
  if (!session) redirect("/minha-conta");

  const favorites = await db.favorite.findMany({
    where: { customerId: session.customerId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          categoryRef: true,
          priceHistory: { orderBy: { createdAt: "desc" }, take: 2 },
        },
      },
    },
  });
  const active = favorites.filter((f) => f.product.status === "ACTIVE");

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="conta" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Meus favoritos</h1>

        {active.length === 0 ? (
          <p className="mt-10 rounded-xl bg-white/5 p-6 text-slate-300">
            Você ainda não salvou nenhum produto. Toque no 🤍 de um produto na{" "}
            <Link href="/loja" className="text-amber-400 underline">
              loja
            </Link>{" "}
            para guardá-lo aqui.
          </p>
        ) : (
          <div className="mt-6 flex flex-wrap gap-4">
            {active.map((f) => (
              <div key={f.id} className="flex flex-col gap-2">
                <ProductMiniCard product={f.product} />
                <form action={toggleFavorite}>
                  <input type="hidden" name="productId" value={f.product.id} />
                  <button
                    type="submit"
                    className="text-xs font-semibold text-red-300 hover:text-red-200"
                  >
                    Remover dos favoritos
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
