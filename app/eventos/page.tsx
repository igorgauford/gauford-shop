import ShopHeader from "@/components/shop/ShopHeader";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EventosPage() {
  const events = await db.event.findMany({
    where: { active: true },
    orderBy: { startsAt: "asc" },
  });
  const now = new Date();
  const upcoming = events.filter((e) => !e.endsAt || e.endsAt >= now);
  const past = events.filter((e) => e.endsAt && e.endsAt < now);

  const card = (e: (typeof events)[number]) => (
    <div
      key={e.id}
      className="overflow-hidden rounded-xl bg-white text-slate-900 shadow"
    >
      {e.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.imageUrl} alt={e.title} className="h-44 w-full object-cover" />
      )}
      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">
          {e.startsAt.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "long",
            hour: "2-digit",
            minute: "2-digit",
          })}
          {e.endsAt
            ? ` — até ${e.endsAt.toLocaleString("pt-BR", { day: "2-digit", month: "long" })}`
            : ""}
        </p>
        <h2 className="mt-1 text-xl font-bold">{e.title}</h2>
        {e.description && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {e.description}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="eventos" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Eventos</h1>
        {upcoming.length === 0 && past.length === 0 ? (
          <p className="mt-8 rounded-xl bg-white/5 p-6 text-slate-300">
            Nenhum evento no momento. Fique de olho — promoções e eventos da
            loja aparecem aqui.
          </p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcoming.map(card)}
            </div>
            {past.length > 0 && (
              <>
                <h2 className="mt-10 text-xl font-bold text-slate-300">
                  Eventos anteriores
                </h2>
                <div className="mt-4 grid gap-4 opacity-70 md:grid-cols-2 lg:grid-cols-3">
                  {past.map(card)}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
