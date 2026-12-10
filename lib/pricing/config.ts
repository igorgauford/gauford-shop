import type { PricingConfig } from "@prisma/client";

import { db } from "@/lib/db";

/** A configuração de precificação é uma linha única (id = 1). */
export async function getPricingConfig(): Promise<PricingConfig> {
  return db.pricingConfig.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}
