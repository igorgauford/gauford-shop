import SupplierForm from "@/components/admin/SupplierForm";

export default function NewSupplierPage() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Novo fornecedor
      </h1>
      <SupplierForm />
    </div>
  );
}
