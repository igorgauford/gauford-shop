import { NextResponse } from "next/server";

import { runSync } from "@/lib/sync/run";

/**
 * Endpoint da sincronização automática. Protegido por CRON_SECRET
 * (cabeçalho x-cron-secret). Sem o segredo configurado, responde 503 —
 * a automação nunca roda aberta.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { message: "CRON_SECRET nao configurado" },
      { status: 503 },
    );
  }
  if (request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json({ message: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await runSync();
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("cron sync error", error);
    return NextResponse.json({ message: "sync failed" }, { status: 500 });
  }
}
