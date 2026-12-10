import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  createCustomerToken,
  getValidCustomerSession,
  setCustomerCookie,
} from "@/lib/customer-auth";
import { isAppleConfigured, verifyAppleIdToken } from "@/lib/customers/apple";
import { db } from "@/lib/db";
import { publicOrigin } from "@/lib/http/public-origin";

export const dynamic = "force-dynamic";

function fail(origin: string, erro: string) {
  const res = NextResponse.redirect(new URL(`/minha-conta?erro=${erro}`, origin));
  res.cookies.delete("gauford_apple_oauth");
  return res;
}

/**
 * Retorno da Apple (form_post). Mesmas regras do Google: nunca
 * funde contas por e-mail; vínculo só logado, pela área de
 * segurança. NÃO TESTADO com conta Apple real (Etapa 5).
 */
export async function POST(request: Request) {
  const origin = publicOrigin(request);
  if (!isAppleConfigured()) return fail(origin, "apple-off");

  const form = await request.formData().catch(() => null);
  const idToken = String(form?.get("id_token") || "");
  const state = String(form?.get("state") || "");
  const oauthCookie = cookies().get("gauford_apple_oauth")?.value || "";
  const [savedState, mode] = oauthCookie.split(":");
  if (!idToken || !state || !savedState || state !== savedState) {
    return fail(origin, "apple-state");
  }

  const profile = await verifyAppleIdToken(idToken);
  if (!profile || !profile.emailVerified) return fail(origin, "apple-falhou");

  const identity = await db.socialIdentity.findUnique({
    where: {
      provider_providerUserId: { provider: "apple", providerUserId: profile.sub },
    },
    include: { customer: true },
  });
  const session = await getValidCustomerSession();

  if (session && mode === "link") {
    if (identity && identity.customerId !== session.customerId) {
      return fail(origin, "apple-outra-conta");
    }
    if (!identity) {
      await db.socialIdentity.create({
        data: {
          customerId: session.customerId,
          provider: "apple",
          providerUserId: profile.sub,
          email: profile.email,
        },
      });
    }
    const res = NextResponse.redirect(new URL("/minha-conta?ok=apple-vinculado", origin));
    res.cookies.delete("gauford_apple_oauth");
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
    res.cookies.delete("gauford_apple_oauth");
    return res;
  }

  const existing = await db.customer.findUnique({
    where: { email: profile.email },
    select: { id: true },
  });
  return fail(origin, existing ? "apple-ja-existe" : "apple-sem-conta");
}
