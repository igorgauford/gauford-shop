export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b1f3a]">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-amber-400" />
      <p className="text-sm text-slate-300">Carregando…</p>
    </div>
  );
}
