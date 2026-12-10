import { cookies } from "next/headers";
import { publicUrl } from "@/lib/http/public-origin";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import {
  exchangeMlCode,
  getMlSupplier,
} from "@/lib/suppliers/mercadolivre";

/**
 * Retorno do OAuth do Mercado Livre (redirect URI registrada no app).
 * Troca o código por tokens e os salva criptografados no fornecedor.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = cookies().get("ml_oauth_state")?.value;
  cookies().delete("ml_oauth_state");

  const supplier = await getMlSupplier();
  const back = (suffix: string) =>
    NextResponse.redirect(
      publicUrl(
        request,
        supplier ? `/admin/fornecedores/${supplier.id}${suffix}` : `/admin/fornecedores${suffix}`,
      ),
    );

  if (!code || !state || !expected || state !== expected) {
    return back("?ml=erro-estado");
  }

  try {
    await exchangeMlCode(code);
    if (supplier) {
      await db.supplier.update({
        where: { id: supplier.id },
        data: {
          active: true,
          integrationMode: "API_CATALOG",
          lastSyncAt: new Date(),
          lastError: null,
        },
      });
      await db.integrationLog.create({
        data: {
          supplierId: supplier.id,
          scope: "oauth",
          level: "INFO",
          message: "Mercado Livre conectado via OAuth (catálogo/preços).",
        },
      });
    }
    return back("?ml=conectado");
  } catch (error) {
    if (supplier) {
      await db.supplier.update({
        where: { id: supplier.id },
        data: {
          lastError:
            error instanceof Error ? error.message : "Falha no OAuth do ML",
        },
      });
    }
    return back("?ml=erro-troca");
  }
}
