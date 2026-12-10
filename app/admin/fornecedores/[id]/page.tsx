import { notFound } from "next/navigation";

import SupplierForm from "@/components/admin/SupplierForm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditSupplierPage({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!id) notFound();
  const supplier = await db.supplier.findUnique({ where: { id } });
  if (!supplier) notFound();

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Editar fornecedor — {supplier.name}
      </h1>
      <SupplierForm supplier={supplier} />
    </div>
  );
}
