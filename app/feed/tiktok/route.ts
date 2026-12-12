import { buildTiktokFeedCsv } from "@/lib/marketing/feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const csv = await buildTiktokFeedCsv();
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8" },
  });
}
