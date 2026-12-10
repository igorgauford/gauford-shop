import { randomBytes } from "crypto";
import { publicUrl } from "@/lib/http/public-origin";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  buildMlAuthorizeUrl,
  getMlCredentials,
  getMlSupplier,
} from "@/lib/suppliers/mercadolivre";

/**
 * Inicia a conexão OAuth com o Mercado Livre. Só admin com acesso a
 * Fornecedores. Exige client_id/secret do app já salvos (criptografados)
 * no cadastro do fornecedor.
 */
export async function GET(request: Request) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.redirect(publicUrl(request, "/admin/login"));
  }
  if (!can(session.role, "FORNECEDORES")) {
    return NextResponse.redirect(publicUrl(request, "/admin"));
  }

  const supplier = await getMlSupplier();
  const creds = await getMlCredentials();
  if (!supplier || !creds.clientId) {
    const target = supplier
      ? `/admin/fornecedores/${supplier.id}?ml=sem-credenciais`
      : "/admin/fornecedores?ml=sem-fornecedor";
    return NextResponse.redirect(publicUrl(request, target));
  }

  const state = randomBytes(16).toString("hex");
  cookies().set("ml_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return NextResponse.redirect(buildMlAuthorizeUrl(state, creds.clientId));
}
