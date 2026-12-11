"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type MarketplaceProductStatus } from "@prisma/client";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type AdminArea } from "@/lib/permissions";

function requireArea(area: AdminArea) {
  const session = getAdminSession();
  if (!session || !can(session.role, area)) {
    throw new Error("Acesso negado");
  }
  return session;
}

/** "199,90" -> 19990 (centavos). Retorna null se vazio/inválido. */
function parseReais(value: FormDataEntryValue | null): number | null {
  const raw = String(value || "").trim().replace(/\./g, "").replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

function parseIntOrNull(value: FormDataEntryValue | null): number | null {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/* ------------------------------- Categorias ------------------------------ */

export async function createCategory(formData: FormData) {
  revalidateTag("catalog");
  requireArea("CATEGORIAS");
  const name = String(formData.get("name") || "").trim();
  if (!name) throw new Error("Informe o nome da categoria");
  const parentId = parseIntOrNull(formData.get("parentId"));
  const marginRaw = String(formData.get("marginPercent") || "").trim().replace(",", ".");
  const marginPercent = marginRaw ? Number(marginRaw) : null;
  const icon = String(formData.get("icon") || "").trim() || null;
  const parsedLimit = parseIntOrNull(formData.get("productLimit"));
  const productLimit = parsedLimit !== null && parsedLimit >= 0 ? parsedLimit : null;
  await db.category.create({
    data: {
      name,
      slug: slugify(name),
      icon,
      parentId,
      productLimit,
      marginPercent: Number.isFinite(marginPercent) ? marginPercent : null,
    },
  });
  revalidatePath("/admin/categorias");
  revalidatePath("/loja");
}

export async function setCategoryMargin(formData: FormData) {
  revalidateTag("catalog");
  requireArea("CATEGORIAS");
  const id = Number(formData.get("id"));
  if (!id) throw new Error("Categoria inválida");
  const raw = String(formData.get("marginPercent") || "").trim().replace(",", ".");
  const marginPercent = raw ? Number(raw) : null;
  await db.category.update({
    where: { id },
    data: { marginPercent: Number.isFinite(marginPercent) ? marginPercent : null },
  });
  revalidatePath("/admin/categorias");
}

export async function setCategoryIcon(formData: FormData) {
  revalidateTag("catalog");
  requireArea("CATEGORIAS");
  const id = Number(formData.get("id"));
  if (!id) throw new Error("Categoria inválida");
  const icon = String(formData.get("icon") || "").trim() || null;
  await db.category.update({ where: { id }, data: { icon } });
  revalidatePath("/admin/categorias");
  revalidatePath("/loja");
}

export async function setCategoryProductLimit(formData: FormData) {
  revalidateTag("catalog");
  requireArea("CATEGORIAS");
  const id = Number(formData.get("id"));
  if (!id) throw new Error("Categoria inválida");
  const parsed = parseIntOrNull(formData.get("productLimit"));
  const productLimit = parsed !== null && parsed >= 0 ? parsed : null;
  await db.category.update({ where: { id }, data: { productLimit } });
  revalidatePath("/admin/categorias");
  revalidatePath("/loja");
}

export async function toggleCategory(formData: FormData) {
  revalidateTag("catalog");
  requireArea("CATEGORIAS");
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Categoria inválida");
  await db.category.update({ where: { id }, data: { active } });
  revalidatePath("/admin/categorias");
  revalidatePath("/loja");
}

/* -------------------------------- Produtos ------------------------------- */

export async function saveProduct(formData: FormData) {
  revalidateTag("catalog");
  requireArea("PRODUTOS");
  const id = parseIntOrNull(formData.get("id"));
  const supplierId = parseIntOrNull(formData.get("supplierId"));
  const title = String(formData.get("title") || "").trim();
  const sourceUrl = String(formData.get("sourceUrl") || "").trim();
  const costCents = parseReais(formData.get("cost"));
  const salePriceCents = parseReais(formData.get("salePrice"));
  if (!supplierId || !title || !sourceUrl || costCents === null || salePriceCents === null) {
    throw new Error("Preencha fornecedor, título, link de origem, custo e preço de venda");
  }
  const status = String(
    formData.get("status") || "DRAFT",
  ) as MarketplaceProductStatus;

  // Especificações: uma por linha, no formato "Chave: Valor".
  const specs: Record<string, string> = {};
  for (const line of String(formData.get("specs") || "").split("\n")) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim();
      if (k && v) specs[k] = v;
    }
  }
  // Galeria: uma URL por linha, na ordem em que devem aparecer.
  const gallery = String(formData.get("gallery") || "")
    .split("\n")
    .map((u) => u.trim())
    .filter((u) => u.length > 0);
  // Tamanhos: texto separado por vírgula ("PP, P, M, G, GG") virando
  // a lista JSON de variantes; campo vazio = produto sem tamanhos.
  const variants = String(formData.get("variants") || "")
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
  // Cores: mesmo formato dos tamanhos ("Preto, Branco, Azul");
  // campo vazio = produto sem cores.
  const colors = String(formData.get("colors") || "")
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
  // Fotos por opção (JSON): { "variants": { "Rótulo": "url" },
  // "colors": { "Cor": "url" } } — a galeria mostra a foto da opção
  // clicada. JSON inválido ou vazio = sem fotos por opção.
  let optionImages: Prisma.InputJsonValue | typeof Prisma.DbNull =
    Prisma.DbNull;
  const optionImagesRaw = String(formData.get("optionImages") || "").trim();
  if (optionImagesRaw) {
    try {
      const parsed: unknown = JSON.parse(optionImagesRaw);
      if (parsed && typeof parsed === "object") optionImages = parsed;
    } catch {
      optionImages = Prisma.DbNull;
    }
  }

  const data = {
    supplierId,
    supplierProductId: String(formData.get("supplierProductId") || "").trim() || null,
    sourceUrl,
    title,
    description: String(formData.get("description") || "").trim() || null,
    imageUrl: String(formData.get("imageUrl") || "").trim() || null,
    videoUrl: String(formData.get("videoUrl") || "").trim() || null,
    brand: String(formData.get("brand") || "").trim() || null,
    variants: variants.length > 0 ? variants : Prisma.DbNull,
    variantName: String(formData.get("variantName") || "").trim() || null,
    colors: colors.length > 0 ? colors : Prisma.DbNull,
    optionImages,
    groupLabel: String(formData.get("groupLabel") || "").trim() || null,
    groupOrder: parseIntOrNull(formData.get("groupOrder")) ?? 999,
    specs: Object.keys(specs).length > 0 ? specs : undefined,
    categoryId: parseIntOrNull(formData.get("categoryId")),
    featured: formData.get("featured") === "on",
    marginPercent: (() => {
      const raw = String(formData.get("marginPercent") || "").trim().replace(",", ".");
      const n = raw ? Number(raw) : null;
      return Number.isFinite(n) ? n : null;
    })(),
    costCents,
    shippingCents: parseReais(formData.get("shipping")) ?? 0,
    salePriceCents,
    status,
    stock: parseIntOrNull(formData.get("stock")),
    estimatedDays: parseIntOrNull(formData.get("estimatedDays")),
    // Cadastro/edição manual = conferência feita agora.
    lastCheckedAt: new Date(),
  };

  const saveGallery = async (productId: number) => {
    await db.productImage.deleteMany({ where: { productId } });
    if (gallery.length > 0) {
      await db.productImage.createMany({
        data: gallery.map((url, i) => ({ productId, url, sortOrder: i })),
      });
    }
  };

  if (id) {
    const before = await db.marketplaceProduct.findUnique({ where: { id } });
    const updated = await db.marketplaceProduct.update({ where: { id }, data });
    await saveGallery(id);
    if (
      before &&
      (before.salePriceCents !== updated.salePriceCents ||
        before.costCents !== updated.costCents ||
        before.shippingCents !== updated.shippingCents)
    ) {
      await db.priceHistory.create({
        data: {
          productId: id,
          costCents: updated.costCents,
          salePriceCents: updated.salePriceCents,
          reason: "manual-edit",
        },
      });
    }
  } else {
    const sku =
      String(formData.get("sku") || "").trim() ||
      `MKT-${Date.now().toString(36).toUpperCase()}`;
    const created = await db.marketplaceProduct.create({ data: { ...data, sku } });
    await saveGallery(created.id);
    await db.priceHistory.create({
      data: {
        productId: created.id,
        costCents: created.costCents,
        salePriceCents: created.salePriceCents,
        reason: "manual-create",
      },
    });
  }

  revalidatePath("/admin/produtos");
  revalidatePath("/loja");
  redirect("/admin/produtos");
}

export async function setProductStatus(formData: FormData) {
  revalidateTag("catalog");
  requireArea("PRODUTOS");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") || "") as MarketplaceProductStatus;
  if (!id || !status) throw new Error("Produto inválido");
  await db.marketplaceProduct.update({
    where: { id },
    data: { status, lastCheckedAt: new Date() },
  });
  revalidatePath("/admin/produtos");
  revalidatePath("/loja");
}
