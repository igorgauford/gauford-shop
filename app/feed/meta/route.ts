import { buildMetaFeedCsv } from "@/lib/marketing/feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const csv = await buildMetaFeedCsv();
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8" },
  });
}
