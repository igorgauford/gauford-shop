import { createVerify } from "crypto";

/**
 * Login com Apple (Etapa 5) — ESTRUTURA PREPARADA, NÃO ATIVA.
 *
 * Depende do Apple Developer Program (assinatura paga, na conta do
 * dono da loja). Só liga com TODAS as variáveis no ambiente:
 * APPLE_CLIENT_ID (Services ID), APPLE_TEAM_ID, APPLE_KEY_ID e
 * APPLE_PRIVATE_KEY (conteúdo da chave .p8). Sem elas, nenhuma tela
 * mostra o botão e as rotas respondem "indisponível".
 *
 * ATENÇÃO: este fluxo ainda NÃO foi testado com uma conta Apple
 * real — só deve ser anunciado aos clientes depois do teste real,
 * como foi feito com o Google.
 */

export function isAppleConfigured(): boolean {
  return Boolean(
    process.env.APPLE_CLIENT_ID &&
      process.env.APPLE_TEAM_ID &&
      process.env.APPLE_KEY_ID &&
      process.env.APPLE_PRIVATE_KEY,
  );
}

export function appleRedirectUri(origin: string): string {
  return `${origin}/api/customer/auth/apple/callback`;
}

export function buildAppleAuthUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID || "",
    redirect_uri: appleRedirectUri(origin),
    response_type: "code id_token",
    response_mode: "form_post",
    scope: "name email",
    state,
  });
  return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
}

interface AppleJwk {
  kid: string;
  kty: string;
  n: string;
  e: string;
}

export interface AppleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
}

/** Valida a assinatura (RS256) e as claims do id_token da Apple. */
export async function verifyAppleIdToken(
  idToken: string,
): Promise<AppleProfile | null> {
  try {
    const [headerB64, payloadB64, signatureB64] = idToken.split(".");
    if (!headerB64 || !payloadB64 || !signatureB64) return null;
    const header = JSON.parse(
      Buffer.from(headerB64, "base64url").toString("utf8"),
    ) as { kid?: string; alg?: string };
    if (header.alg !== "RS256" || !header.kid) return null;

    const keysRes = await fetch("https://appleid.apple.com/auth/keys");
    if (!keysRes.ok) return null;
    const { keys } = (await keysRes.json()) as { keys: AppleJwk[] };
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const { createPublicKey } = await import("crypto");
    const key = createPublicKey({ key: jwk as never, format: "jwk" });
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);
    const ok = verifier.verify(
      key,
      new Uint8Array(Buffer.from(signatureB64, "base64url")),
    );
    if (!ok) return null;

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as {
      sub?: string;
      email?: string;
      email_verified?: boolean | string;
      iss?: string;
      aud?: string;
      exp?: number;
    };
    if (
      payload.iss !== "https://appleid.apple.com" ||
      payload.aud !== process.env.APPLE_CLIENT_ID ||
      !payload.exp ||
      payload.exp * 1000 < Date.now() ||
      !payload.sub ||
      !payload.email
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified:
        payload.email_verified === true || payload.email_verified === "true",
    };
  } catch {
    return null;
  }
}
