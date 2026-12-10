"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { readCart, writeCart } from "@/lib/cart";

/** Adiciona um produto ao carrinho e vai para a página do carrinho. */
export async function addToCart(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Math.max(1, Number(formData.get("qty") || 1));
  if (!productId) throw new Error("Produto inválido");
  const product = await db.marketplaceProduct.findUnique({
    where: { id: productId },
    select: { status: true, stock: true },
  });
  if (!product || product.status !== "ACTIVE") redirect("/loja");
  const items = readCart();
  const existing = items.find((i) => i.productId === productId);
  const maxQty = product.stock ?? 99;
  if (existing) {
    existing.qty = Math.min(maxQty, existing.qty + qty);
  } else {
    items.push({ productId, qty: Math.min(maxQty, qty) });
  }
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}

/** Atualiza a quantidade de um item (0 remove). */
export async function updateCartQty(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty"));
  if (!productId || !Number.isFinite(qty)) throw new Error("Item inválido");
  let items = readCart();
  if (qty <= 0) {
    items = items.filter((i) => i.productId !== productId);
  } else {
    const item = items.find((i) => i.productId === productId);
    if (item) item.qty = Math.min(99, Math.trunc(qty));
  }
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}

/** Remove um item do carrinho. */
export async function removeCartItem(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const items = readCart().filter((i) => i.productId !== productId);
  writeCart(items);
  revalidatePath("/carrinho");
  redirect("/carrinho");
}
