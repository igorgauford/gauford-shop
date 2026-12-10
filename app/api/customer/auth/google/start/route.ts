import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import { buildGoogleAuthUrl, isGoogleConfigured } from "@/lib/customers/google";
import { publicOrigin, publicUrl } from "@/lib/http/public-origin";

export const dynamic = "force-dynamic";

/**
 * Inicia o fluxo Google. mode=link (logado, vinculando) ou login.
 * O state vai num cookie curto e é conferido no retorno — sem
 * state válido, o retorno é recusado.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(publicUrl(request, "/minha-conta?erro=google-off"));
  }
  const mode = url.searchParams.get("mode") === "link" ? "link" : "login";
  const state = randomBytes(24).toString("hex");
  const res = NextResponse.redirect(buildGoogleAuthUrl(publicOrigin(request), state));
  res.cookies.set("gauford_oauth", `${state}:${mode}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 600,
  });
  return res;
}
