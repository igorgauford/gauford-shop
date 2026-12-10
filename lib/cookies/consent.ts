/**
 * Consentimento de cookies (LGPD) — helpers client-safe.
 *
 * O registro do consentimento fica no cookie `gauford_consent` (categoria
 * estritamente necessária), contendo: versão do aviso, categorias
 * autorizadas e a data/hora da decisão. O cliente pode consultar e
 * alterar esse registro a qualquer momento em "Configurações de cookies"
 * (rodapé). Nenhuma categoria adicional é ativada antes do consentimento.
 */

export const CONSENT_COOKIE = "gauford_consent";
export const CONSENT_VERSION = "1.0";
export const OPEN_COOKIE_SETTINGS_EVENT = "gauford:open-cookie-settings";

export interface CookieConsent {
  v: string;
  necessary: true;
  preferences: boolean;
  statistics: boolean;
  marketing: boolean;
  at: string; // ISO 8601 da decisão
}

export function readConsent(): CookieConsent | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  if (!match) return null;
  try {
    const parsed = JSON.parse(
      decodeURIComponent(match.slice(CONSENT_COOKIE.length + 1)),
    ) as CookieConsent;
    if (!parsed || typeof parsed.at !== "string") return null;
    return {
      v: String(parsed.v || ""),
      necessary: true,
      preferences: !!parsed.preferences,
      statistics: !!parsed.statistics,
      marketing: !!parsed.marketing,
      at: parsed.at,
    };
  } catch {
    return null;
  }
}

export function saveConsent(categories: {
  preferences: boolean;
  statistics: boolean;
  marketing: boolean;
}): CookieConsent {
  const consent: CookieConsent = {
    v: CONSENT_VERSION,
    necessary: true,
    preferences: !!categories.preferences,
    statistics: !!categories.statistics,
    marketing: !!categories.marketing,
    at: new Date().toISOString(),
  };
  const maxAge = 60 * 60 * 24 * 365; // 1 ano
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(
    JSON.stringify(consent),
  )}; path=/; max-age=${maxAge}; samesite=lax`;
  window.dispatchEvent(
    new CustomEvent("gauford:consent-changed", { detail: consent }),
  );
  return consent;
}

/** Revoga o consentimento: apaga o registro e volta ao estado inicial. */
export function revokeConsent(): void {
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0; samesite=lax`;
  window.dispatchEvent(
    new CustomEvent("gauford:consent-changed", { detail: null }),
  );
}

/** Abre o painel de configurações de cookies (link do rodapé). */
export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
}

/**
 * Ponto único de consulta para scripts opcionais futuros: uma ferramenta
 * de estatísticas/marketing SÓ pode ser carregada se a categoria
 * correspondente estiver autorizada aqui.
 */
export function hasConsent(
  category: "preferences" | "statistics" | "marketing",
): boolean {
  const consent = readConsent();
  return !!consent && consent[category] === true;
}
