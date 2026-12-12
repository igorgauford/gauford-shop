"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { CouponType } from "@prisma/client";

import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

function requireMarketing() {
  const session = getAdminSession();
  if (!session || !can(session.role, "MARKETING")) {
    throw new Error("Acesso negado");
  }
}

/* -------------------------------- Eventos -------------------------------- */

export async function createEvent(formData: FormData) {
  requireMarketing();
  const title = String(formData.get("title") || "").trim();
  const startsAt = String(formData.get("startsAt") || "");
  if (!title || !startsAt) throw new Error("Informe título e data de início");
  await db.event.create({
    data: {
      title,
      description: String(formData.get("description") || "").trim() || null,
      imageUrl: String(formData.get("imageUrl") || "").trim() || null,
      startsAt: new Date(startsAt),
      endsAt: String(formData.get("endsAt") || "")
        ? new Date(String(formData.get("endsAt")))
        : null,
    },
  });
  revalidatePath("/admin/marketing");
  revalidatePath("/eventos");
}

export async function toggleEvent(formData: FormData) {
  requireMarketing();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Evento inválido");
  await db.event.update({ where: { id }, data: { active } });
  revalidatePath("/admin/marketing");
  revalidatePath("/eventos");
}

/* --------------------------------- Cupons -------------------------------- */

export async function createCoupon(formData: FormData) {
  requireMarketing();
  const code = String(formData.get("code") || "").trim().toUpperCase();
  const type = String(formData.get("type") || "PERCENT") as CouponType;
  const rawValue = String(formData.get("value") || "").replace(",", ".");
  const valueNum = Number(rawValue);
  if (!code || !Number.isFinite(valueNum) || valueNum <= 0) {
    throw new Error("Informe o código e o valor do cupom");
  }
  // PERCENT guarda o percentual inteiro (10 = 10%); FIXED guarda centavos.
  const value =
    type === "PERCENT" ? Math.round(valueNum) : Math.round(valueNum * 100);
  await db.coupon.create({
    data: {
      code,
      type,
      value,
      expiresAt: String(formData.get("expiresAt") || "")
        ? new Date(String(formData.get("expiresAt")))
        : null,
      maxUses: String(formData.get("maxUses") || "")
        ? Number(formData.get("maxUses"))
        : null,
      minSubtotalCents: String(formData.get("minSubtotal") || "")
        ? Math.round(
            Number(String(formData.get("minSubtotal")).replace(",", ".")) *
              100,
          )
        : null,
      firstOrderOnly: formData.get("firstOrderOnly") === "on",
    },
  });
  revalidatePath("/admin/marketing");
}

export async function toggleCoupon(formData: FormData) {
  requireMarketing();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Cupom inválido");
  await db.coupon.update({ where: { id }, data: { active } });
  revalidatePath("/admin/marketing");
}

/* -------------------------------- Banners -------------------------------- */

export async function createBanner(formData: FormData) {
  revalidateTag("catalog");
  requireMarketing();
  const title = String(formData.get("title") || "").trim();
  if (!title) throw new Error("Informe o título do banner");
  await db.banner.create({
    data: {
      title,
      subtitle: String(formData.get("subtitle") || "").trim() || null,
      imageUrl: String(formData.get("imageUrl") || "").trim() || null,
      linkUrl: String(formData.get("linkUrl") || "").trim() || null,
      position:
        String(formData.get("position") || "principal") === "campanha"
          ? "campanha"
          : "principal",
      sortOrder: Number(formData.get("sortOrder")) || 0,
    },
  });
  revalidatePath("/admin/marketing");
  revalidatePath("/");
}

export async function toggleBanner(formData: FormData) {
  revalidateTag("catalog");
  requireMarketing();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) throw new Error("Banner inválido");
  await db.banner.update({ where: { id }, data: { active } });
  revalidatePath("/admin/marketing");
  revalidatePath("/");
}

export async function deleteBanner(formData: FormData) {
  revalidateTag("catalog");
  requireMarketing();
  const id = Number(formData.get("id"));
  if (!id) throw new Error("Banner inválido");
  await db.banner.delete({ where: { id } });
  revalidatePath("/admin/marketing");
  revalidatePath("/");
}
