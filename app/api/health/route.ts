/**
 * Rota leve para manter a instancia do Render acordada (keep-awake).
 * NAO consulta o banco de proposito: pingar a home repuxava o catalogo
 * do Neon e queimava a cota mensal de transferencia (2026-12-18).
 */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok", {
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
}
