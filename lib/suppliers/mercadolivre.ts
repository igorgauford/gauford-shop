import { db } from "@/lib/db";
import { decryptText, encryptText } from "@/lib/suppliers/crypto";

/**
 * Conector Mercado Livre (Etapa 5) — OAuth e API oficial.
 *
 * O que a API autorizada permite: consultar catálogo, preços e estoque.
 * NÃO existe API autorizada para comprar em nome do cliente — pedidos
 * pagos seguem para a fila de processamento assistido.
 *
 * As credenciais (client_id/secret do app "Gauford Marketplace" e os
 * tokens OAuth) ficam no registro do fornecedor, criptografadas.
 */

export interface MlCredentials {
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  userId?: number;
  expiresAt?: string; // ISO — vencimento do access token
}

export function mlRedirectUri(): string {
  const raw = process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000/";
  const base = raw.endsWith("/") ? raw : `${raw}/`;
  return `${base}api/suppliers/mercadolivre/callback`;
}

export async function getMlSupplier() {
  return db.supplier.findFirst({
    where: {
      OR: [
        { name: { contains: "Mercado Livre" } },
        { baseUrl: { contains: "mercadolibre" } },
      ],
    },
  });
}

export async function getMlCredentials(): Promise<MlCredentials> {
  const supplier = await getMlSupplier();
  if (!supplier?.credentialsEnc) return {};
  const plain = decryptText(supplier.credentialsEnc);
  if (!plain) return {};
  try {
    return JSON.parse(plain) as MlCredentials;
  } catch {
    return {};
  }
}

export async function saveMlCredentials(patch: MlCredentials): Promise<void> {
  const supplier = await getMlSupplier();
  if (!supplier) throw new Error("Fornecedor Mercado Livre não cadastrado");
  const current = await getMlCredentials();
  const merged = { ...current, ...patch };
  await db.supplier.update({
    where: { id: supplier.id },
    data: { credentialsEnc: encryptText(JSON.stringify(merged)) },
  });
}

export function buildMlAuthorizeUrl(state: string, clientId: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: mlRedirectUri(),
    state,
  });
  return `https://auth.mercadolivre.com.br/authorization?${params.toString()}`;
}

interface MlTokenResponse {
  access_token: string;
  refresh_token: string;
  user_id: number;
  expires_in: number;
}

async function tokenRequest(body: URLSearchParams): Promise<MlTokenResponse> {
  const res = await fetch("https://api.mercadolibre.com/oauth/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });
  const data = (await res.json()) as MlTokenResponse & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Mercado Livre respondeu ${res.status}`);
  }
  return data;
}

export async function exchangeMlCode(code: string): Promise<MlCredentials> {
  const creds = await getMlCredentials();
  if (!creds.clientId || !creds.clientSecret) {
    throw new Error("client_id/secret do app ainda não cadastrados");
  }
  const data = await tokenRequest(
    new URLSearchParams({
      grant_type: "authorization_code",
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      code,
      redirect_uri: mlRedirectUri(),
    }),
  );
  const saved: MlCredentials = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: data.user_id,
    expiresAt: new Date(Date.now() + data.expires_in * 1000).toISOString(),
  };
  await saveMlCredentials(saved);
  return saved;
}

export async function refreshMlToken(): Promise<MlCredentials> {
  const creds = await getMlCredentials();
  if (!creds.clientId || !creds.clientSecret || !creds.refreshToken) {
    throw new Error("Sem refresh token do Mercado Livre");
  }
  const data = await tokenRequest(
    new URLSearchParams({
      grant_type: "refresh_token",
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
    }),
  );
  const saved: MlCredentials = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: data.user_id,
    expiresAt: new Date(Date.now() + data.expires_in * 1000).toISOString(),
  };
  await saveMlCredentials(saved);
  return saved;
}

/** GET autenticado na API do ML, renovando o token se estiver vencido. */
export async function mlFetch(path: string): Promise<unknown> {
  let creds = await getMlCredentials();
  if (!creds.accessToken) throw new Error("Mercado Livre não conectado");
  if (creds.expiresAt && new Date(creds.expiresAt) <= new Date()) {
    creds = { ...creds, ...(await refreshMlToken()) };
  }
  const res = await fetch(`https://api.mercadolibre.com${path}`, {
    headers: { Authorization: `Bearer ${creds.accessToken}` },
  });
  if (res.status === 401) {
    const renewed = await refreshMlToken();
    const retry = await fetch(`https://api.mercadolibre.com${path}`, {
      headers: { Authorization: `Bearer ${renewed.accessToken}` },
    });
    if (!retry.ok) throw new Error(`Mercado Livre respondeu ${retry.status}`);
    return retry.json();
  }
  if (!res.ok) throw new Error(`Mercado Livre respondeu ${res.status}`);
  return res.json();
}
