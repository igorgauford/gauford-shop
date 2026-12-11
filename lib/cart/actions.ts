"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import {
  parseColors,
  parseVariants,
  readCart,
  writeCart,
  type CartItem,
} from "@/lib/cart";

/** Identidade de uma linha do carrinho: produto + tamanho + cor. */
function sameLine(
  i: CartItem,
  productId: number,
  variant?: string,
  color?: string,
) {
  return (
    i.productId === productId &&
    (i.variant || undefined) === variant &&
    (i.color || undefined) === color
  );
}

function formVariant(formData: FormData): string | undefined {
  const raw = String(formData.get("variant") || "").trim();
  return raw ? raw : undefined;
}

function formColor(formData: FormData): string | undefined {
  const raw = String(formData.get("color") || "").trim();
  return raw ? raw : undefined;
}

/** Adiciona um produto ao carrinho e vai para a página do carrinho. */
export async function addToCart(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Math.max(1, Number(formData.get("qty") || 1));
  if (!productId) throw new Error("Produto inválido");
  const product = await db.marketplaceProduct.findUnique({
    where: { id: productId },
    select: { status: true, stock: true, variants: true, colors: true },
  });
  if (!product || product.status !== "ACTIVE") redirect("/loja");
  // Produto com tamanhos exige a escolha de um tamanho válido.
  const sizes = parseVariants(product.variants);
  let variant: string | undefined;
  if (sizes.length > 0) {
    variant = formVariant(formData);
    if (!variant) throw new Error("Selecione um tamanho para este produto");
    if (!sizes.includes(variant)) throw new Error("Tamanho inválido");
  }
  // Produto com cores exige a escolha de uma cor válida.
  const colorOptions = parseColors(product.colors);
  let color: string | undefined;
  if (colorOptions.length > 0) {
    color = formColor(formData);
    if (!color) throw new Error("Selecione uma cor para este produto");
    if (!colorOptions.includes(color)) throw new Error("Cor inválida");
  }
  const items = readCart();
  const existing = items.find((i) => sameLine(i, productId, variant, color));
  const maxQty = product.stock ?? 99;
  if (existing) {
    existing.qty = Math.min(maxQty, existing.qty + qty);
  } else {
    items.push({
      productId,
      qty: Math.min(maxQty, qty),
      ...(variant ? { variant } : {}),
      ...(color ? { color } : {}),
    });
  }
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}

/** Atualiza a quantidade de um item (0 remove). */
export async function updateCartQty(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty"));
  const variant = formVariant(formData);
  const color = formColor(formData);
  if (!productId || !Number.isFinite(qty)) throw new Error("Item inválido");
  let items = readCart();
  if (qty <= 0) {
    items = items.filter((i) => !sameLine(i, productId, variant, color));
  } else {
    const item = items.find((i) => sameLine(i, productId, variant, color));
    if (item) item.qty = Math.min(99, Math.trunc(qty));
  }
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}

/**
 * Remove do cookie os itens cujos produtos não estão ACTIVE
 * (saíram de estoque, foram pausados etc.). Chamado pela página
 * do carrinho quando o cookie tem itens que não são exibidos.
 */
export async function pruneCart() {
  const items = readCart();
  if (items.length === 0) return;
  const active = await db.marketplaceProduct.findMany({
    where: {
      id: { in: items.map((i) => i.productId) },
      status: "ACTIVE",
    },
    select: { id: true },
  });
  const ok = new Set(active.map((p) => p.id));
  const kept = items.filter((i) => ok.has(i.productId));
  if (kept.length !== items.length) {
    writeCart(kept);
    revalidatePath("/carrinho");
  }
}

/** Remove um item do carrinho. */
export async function removeCartItem(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const variant = formVariant(formData);
  const color = formColor(formData);
  const items = readCart().filter(
    (i) => !sameLine(i, productId, variant, color),
  );
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}
