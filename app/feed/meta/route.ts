import { buildMetaFeedCsv } from "@/lib/marketing/feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const csv = await buildMetaFeedCsv();
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      // CDN/navegador podem guardar 1h (cota do Neon, 2026-12-18).
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
