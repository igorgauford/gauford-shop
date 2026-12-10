import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import { buildAppleAuthUrl, isAppleConfigured } from "@/lib/customers/apple";
import { publicOrigin, publicUrl } from "@/lib/http/public-origin";

export const dynamic = "force-dynamic";

/** Inicia o fluxo Apple (quando configurado). Ver lib/customers/apple.ts. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isAppleConfigured()) {
    return NextResponse.redirect(publicUrl(request, "/minha-conta?erro=apple-off"));
  }
  const mode = url.searchParams.get("mode") === "link" ? "link" : "login";
  const state = randomBytes(24).toString("hex");
  const res = NextResponse.redirect(buildAppleAuthUrl(publicOrigin(request), state));
  res.cookies.set("gauford_apple_oauth", `${state}:${mode}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 600,
  });
  return res;
}
