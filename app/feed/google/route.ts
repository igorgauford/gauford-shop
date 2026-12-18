import { buildGoogleFeedXml } from "@/lib/marketing/feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const xml = await buildGoogleFeedXml();
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      // CDN/navegador podem guardar 1h (cota do Neon, 2026-12-18).
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
