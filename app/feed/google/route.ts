import { buildGoogleFeedXml } from "@/lib/marketing/feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const xml = await buildGoogleFeedXml();
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
