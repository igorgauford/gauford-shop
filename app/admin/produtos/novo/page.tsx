import AccessDenied from "@/components/admin/AccessDenied";
import ProductForm from "@/components/admin/ProductForm";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "PRODUTOS")) return <AccessDenied />;

  const [suppliers, categories] = await Promise.all([
    db.supplier.findMany({ orderBy: { name: "asc" } }),
    db.category.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Novo produto</h1>
      {suppliers.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm text-slate-500 shadow">
          Cadastre um fornecedor antes de cadastrar produtos.
        </p>
      ) : (
        <ProductForm suppliers={suppliers} categories={categories} />
      )}
    </div>
  );
}
