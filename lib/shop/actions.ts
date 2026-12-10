"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";

/** Alterna o produto nos favoritos do cliente logado. */
export async function toggleFavorite(formData: FormData) {
  const productId = Number(formData.get("productId"));
  if (!productId) throw new Error("Produto inválido");
  const session = getCustomerSession();
  if (!session) redirect("/minha-conta");
  const existing = await db.favorite.findUnique({
    where: {
      customerId_productId: {
        customerId: session.customerId,
        productId,
      },
    },
  });
  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
  } else {
    await db.favorite.create({
      data: { customerId: session.customerId, productId },
    });
  }
  revalidatePath(`/loja/${productId}`);
  revalidatePath("/loja");
  revalidatePath("/favoritos");
}

/** Cria uma avaliação de produto (nome do cliente logado ou informado). */
export async function createReview(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") || "").trim() || null;
  if (!productId || !rating || rating < 1 || rating > 5) {
    throw new Error("Avaliação inválida");
  }
  const session = getCustomerSession();
  let authorName = String(formData.get("authorName") || "").trim();
  let customerId: number | null = null;
  if (session) {
    const customer = await db.customer.findUnique({
      where: { id: session.customerId },
    });
    if (customer) {
      authorName = customer.name;
      customerId = customer.id;
    }
  }
  if (!authorName) throw new Error("Informe seu nome para avaliar");
  await db.review.create({
    data: { productId, customerId, authorName, rating, comment },
  });
  revalidatePath(`/loja/${productId}`);
  redirect(`/loja/${productId}#avaliacoes`);
}
