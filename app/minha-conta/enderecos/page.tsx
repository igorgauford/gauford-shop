import { redirect } from "next/navigation";

import AddressesManager from "@/components/customer/AddressesManager";
import ShopHeader from "@/components/shop/ShopHeader";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { formatPhonePartial } from "@/lib/customers/phone";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EnderecosPage() {
  const session = await getValidCustomerSession();
  if (!session) redirect("/minha-conta");
  const customer = await db.customer.findUnique({
    where: { id: session.customerId },
  });
  if (!customer) redirect("/minha-conta");
  const addresses = await db.customerAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="conta" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Meus endereços</h1>
        <p className="mt-1 max-w-md text-sm text-slate-300">
          A compra só é finalizada com um endereço de entrega cadastrado —
          ele é usado no pedido e no rastreio da entrega.
        </p>
        <div className="mt-6 max-w-md">
          <AddressesManager
            initial={addresses}
            defaultName={customer.name}
            defaultPhone={customer.phone ? formatPhonePartial(customer.phone) : ""}
          />
        </div>
      </main>
    </div>
  );
}
