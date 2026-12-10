"use server";

import { revalidateTag } from "next/cache";

import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

/**
 * Importador por URL (Etapa 3).
 *
 * Sem scraping: a importação NÃO acessa o site do fornecedor. Ela cria um
 * rascunho a partir do link colado (o título inicial vem do próprio
 * endereço) e o cadastro é completado no painel, onde custo, preço e
 * margem são conferidos por uma pessoa.
 */
function titleFromUrl(sourceUrl: string): string {
  let title = "Produto importado — completar cadastro";
  try {
    const url = new URL(sourceUrl);
    const segments = url.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1] || "";
    const cleaned = decodeURIComponent(last)
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();
    if (cleaned.length >= 4) {
      title = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  } catch {
    // Mantém o título genérico.
  }
  return title;
}

export async function importFromUrl(formData: FormData) {
  revalidateTag("catalog");
  const session = getAdminSession();
  if (!session || !can(session.role, "IMPORTAR")) {
    throw new Error("Acesso negado");
  }

  const sourceUrl = String(formData.get("sourceUrl") || "").trim();
  const supplierId = Number(formData.get("supplierId"));
  if (!supplierId || !/^https?:\/\//i.test(sourceUrl)) {
    throw new Error("Informe o fornecedor e um link válido (https://…)");
  }

  const existing = await db.marketplaceProduct.findFirst({
    where: { sourceUrl },
    select: { id: true },
  });
  if (existing) {
    redirect(`/admin/produtos/${existing.id}?aviso=duplicado`);
  }

  const title = titleFromUrl(sourceUrl);

  const created = await db.marketplaceProduct.create({
    data: {
      sku: `MKT-${Date.now().toString(36).toUpperCase()}`,
      supplierId,
      sourceUrl,
      title,
      costCents: 0,
      shippingCents: 0,
      salePriceCents: 0,
      status: "DRAFT",
    },
  });

  await db.integrationLog.create({
    data: {
      supplierId,
      scope: "import",
      level: "INFO",
      message: `Produto importado por URL como rascunho: ${sourceUrl}`,
    },
  });

  redirect(`/admin/produtos/${created.id}?aviso=importado`);
}

/**
 * Importação em lote: um link por linha. Cria rascunhos, pula duplicados
 * (mesmo link) e links inválidos, e volta com o resumo na URL.
 */
export async function importBatch(formData: FormData) {
  revalidateTag("catalog");
  const session = getAdminSession();
  if (!session || !can(session.role, "IMPORTAR")) {
    throw new Error("Acesso negado");
  }
  const supplierId = Number(formData.get("supplierId"));
  if (!supplierId) throw new Error("Informe o fornecedor");
  const urls = String(formData.get("urls") || "")
    .split(/\r?\n/)
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 100);

  let created = 0;
  let duplicated = 0;
  let invalid = 0;
  for (const sourceUrl of urls) {
    if (!/^https?:\/\//i.test(sourceUrl)) {
      invalid++;
      continue;
    }
    const existing = await db.marketplaceProduct.findFirst({
      where: { sourceUrl },
      select: { id: true },
    });
    if (existing) {
      duplicated++;
      continue;
    }
    await db.marketplaceProduct.create({
      data: {
        sku: `MKT-${Date.now().toString(36).toUpperCase()}${created}`,
        supplierId,
        sourceUrl,
        title: titleFromUrl(sourceUrl),
        costCents: 0,
        shippingCents: 0,
        salePriceCents: 0,
        status: "DRAFT",
      },
    });
    created++;
  }

  await db.integrationLog.create({
    data: {
      supplierId,
      scope: "import",
      level: "INFO",
      message: `Importação em lote: ${created} rascunho(s) criado(s), ${duplicated} duplicado(s) pulado(s), ${invalid} link(s) inválido(s).`,
    },
  });

  redirect(
    `/admin/importar?lote=${created},${duplicated},${invalid}`,
  );
}
