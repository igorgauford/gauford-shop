export default function LojaLoading() {
  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <div className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mt-8 h-9 w-40 animate-pulse rounded bg-white/10" />
        <div className="mt-6 flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 w-24 animate-pulse rounded-full bg-white/10" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-white/5">
              <div className="h-40 animate-pulse bg-white/10" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
