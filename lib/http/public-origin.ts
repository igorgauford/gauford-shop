/**
 * Origem pública da loja. Atrás do proxy do Render, request.url
 * aponta para o endereço INTERNO (localhost:<porta>) — redirects e
 * URLs de retorno OAuth montados com ele quebram (o Google recusou
 * com redirect_uri_mismatch e o "Sair" mandava para localhost).
 * Ordem: env explícita → cabeçalhos do proxy → URL da requisição.
 */
export function publicOrigin(request: Request): string {
  const env = process.env.NEXT_PUBLIC_WEBSITE_URL;
  if (env) return env.replace(/\/+$/, "");
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (host) {
    const proto = request.headers.get("x-forwarded-proto") || "https";
    return `${proto}://${host}`;
  }
  return new URL(request.url).origin;
}

export function publicUrl(request: Request, path: string): URL {
  return new URL(path, publicOrigin(request));
}
