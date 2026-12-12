import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function deviceOf(ua: string): string {
  if (/bot|crawler|spider|crawling/i.test(ua)) return "bot";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "celular";
  return "computador";
}

function clean(v: unknown, max = 200): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s ? s : null;
}

// Registra uma visita (pageview) vinda do beacon público. Sem IP bruto e
// sem nenhum dado pessoal; bots e páginas de admin são ignorados.
export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") || "";
    const device = deviceOf(ua);
    if (device === "bot") return new Response(null, { status: 204 });

    const body = (await req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) return new Response(null, { status: 204 });

    const path = clean(body.path, 300);
    const sessionId = clean(body.sessionId, 64);
    if (!path || !sessionId || path.startsWith("/admin")) {
      return new Response(null, { status: 204 });
    }

    await db.visit.create({
      data: {
        path,
        sessionId,
        referrer: clean(body.referrer, 300),
        utmSource: clean(body.utmSource, 100),
        utmMedium: clean(body.utmMedium, 100),
        utmCampaign: clean(body.utmCampaign, 100),
        gclid: clean(body.gclid, 200),
        device,
        country: clean(req.headers.get("cf-ipcountry"), 8),
        region: clean(req.headers.get("cf-region"), 100),
        city: clean(req.headers.get("cf-ipcity"), 100),
      },
    });
  } catch {
    // Estatística nunca pode quebrar a navegação do visitante.
  }
  return new Response(null, { status: 204 });
}
