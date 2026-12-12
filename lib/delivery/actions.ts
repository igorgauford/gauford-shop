"use server";

import { db } from "@/lib/db";
import {
  estimateDelivery,
  formatEstimate,
  type DeliveryEstimate,
} from "@/lib/delivery/estimate";

export interface ProductEstimateResult {
  ok: boolean;
  message: string;
  minDays?: number;
  maxDays?: number;
  minDate?: string;
  maxDate?: string;
}

/** Calcula o prazo de entrega de um produto para o CEP informado. */
export async function estimateForProduct(
  productId: number,
  cep: string,
): Promise<ProductEstimateResult> {
  const digits = (cep || "").replace(/\D/g, "");
  if (digits.length !== 8) {
    return { ok: false, message: "Digite um CEP válido com 8 números." };
  }
  const product = await db.marketplaceProduct.findUnique({
    where: { id: productId },
    select: {
      id: true,
      supplier: { select: { dispatchDays: true, originUf: true } },
    },
  });
  if (!product) return { ok: false, message: "Produto não encontrado." };
  const est: DeliveryEstimate | null = estimateDelivery(
    product.supplier?.dispatchDays ?? 2,
    product.supplier?.originUf ?? "SP",
    digits,
  );
  if (!est) return { ok: false, message: "Não foi possível calcular para esse CEP." };
  return {
    ok: true,
    message: formatEstimate(est),
    minDays: est.minDays,
    maxDays: est.maxDays,
    minDate: est.minDate.toISOString(),
    maxDate: est.maxDate.toISOString(),
  };
}
