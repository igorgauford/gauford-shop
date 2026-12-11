import { NextRequest, NextResponse } from "next/server";

const COOKIE = "gauford_admin";
const OLD_HOST = "gauford-shop.onrender.com";
const NEW_ORIGIN = "https://gauford.com.br";

function b64url(buf: ArrayBuffer): string {
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function tokenValid(
  token: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!token || !secret) return false;
  const [data, sig] = token.split(".");
  if (!data || !sig) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data),
  );
  if (b64url(mac) !== sig) return false;
  try {
    const payload = JSON.parse(
      atob(data.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return typeof payload.exp === "number" && Date.now() <= payload.exp;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Endereço antigo (*.onrender.com) → domínio oficial, 301 preservando o
  // caminho. Rotas /api/ NÃO são redirecionadas: webhooks do PagBank, a
  // rotina de sincronização e os retornos de login dependem delas.
  const host = req.headers.get("host") || "";
  if (host === OLD_HOST && !pathname.startsWith("/api/")) {
    const url = new URL(req.url);
    url.protocol = "https:";
    url.host = "gauford.com.br";
    url.port = "";
    return NextResponse.redirect(url, 301);
  }

  // Página de Coins desativada (a loja não vende mais Kakele Coins):
  // redirecionamento permanente pra loja.
  if (pathname === "/coins" || pathname.startsWith("/coins/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/loja";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }

  // Guarda do painel administrativo (comportamento original).
  const isAdminPath =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin");
  if (!isAdminPath) {
    return NextResponse.next();
  }
  if (pathname === "/admin/login" || pathname === "/api/admin/login") {
    return NextResponse.next();
  }
  const ok = await tokenValid(
    req.cookies.get(COOKIE)?.value,
    process.env.AUTH_SECRET || "",
  );
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
