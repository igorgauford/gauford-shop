import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  createCustomerToken,
  getValidCustomerSession,
  setCustomerCookie,
} from "@/lib/customer-auth";
import { exchangeGoogleCode, isGoogleConfigured } from "@/lib/customers/google";
import { db } from "@/lib/db";
import { publicOrigin } from "@/lib/http/public-origin";

export const dynamic = "force-dynamic";

function fail(origin: string, erro: string) {
  const res = NextResponse.redirect(new URL(`/minha-conta?erro=${erro}`, origin));
  res.cookies.delete("gauford_oauth");
  return res;
}

/**
 * Retorno do Google. Regras:
 * - Identidade Google já vinculada → entra na conta vinculada.
 * - Logado (modo link) → vincula a ESTA conta; se a identidade já
 *   for de outra conta, recusa.
 * - Sem vínculo e sem sessão → NUNCA funde por e-mail: se já existe
 *   conta com o e-mail, manda entrar com a senha e vincular por
 *   dentro; se não existe, manda criar a conta (o Google sozinho
 *   não cria conta Gauford — falta CPF, nascimento, celular e
 *   pergunta secreta).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = publicOrigin(request);
  if (!isGoogleConfigured()) return fail(origin, "google-off");

  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  // cookies() do Next ja decodifica o valor (ele e gravado com
  // encodeURIComponent: "state:modo" vira "state%3Amodo" no header
  // cru — ler o header na mao quebrava a comparacao do state).
  const oauthCookie = cookies().get("gauford_oauth")?.value || "";
  const [savedState, mode] = oauthCookie.split(":");
  if (!code || !state || !savedState || state !== savedState) {
    return fail(origin, "google-state");
  }

  const profile = await exchangeGoogleCode(origin, code);
  if (!profile || !profile.emailVerified) {
    return fail(origin, "google-falhou");
  }

  const identity = await db.socialIdentity.findUnique({
    where: {
      provider_providerUserId: { provider: "google", providerUserId: profile.sub },
    },
    include: { customer: true },
  });

  const session = await getValidCustomerSession();

  if (session && mode === "link") {
    if (identity && identity.customerId !== session.customerId) {
      return fail(origin, "google-outra-conta");
    }
    if (!identity) {
      await db.socialIdentity.create({
        data: {
          customerId: session.customerId,
          provider: "google",
          providerUserId: profile.sub,
          email: profile.email,
        },
      });
    }
    const res = NextResponse.redirect(new URL("/minha-conta?ok=google-vinculado", origin));
    res.cookies.delete("gauford_oauth");
    return res;
  }

  if (identity) {
    setCustomerCookie(
      createCustomerToken(
        identity.customer.id,
        identity.customer.email,
        identity.customer.sessionVersion,
      ),
    );
    const res = NextResponse.redirect(new URL("/minha-conta", origin));
    res.cookies.delete("gauford_oauth");
    return res;
  }

  const existing = await db.customer.findUnique({
    where: { email: profile.email },
    select: { id: true },
  });
  return fail(origin, existing ? "google-ja-existe" : "google-sem-conta");
}
