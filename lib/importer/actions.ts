"use server";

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
export async function importFromUrl(formData: FormData) {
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
