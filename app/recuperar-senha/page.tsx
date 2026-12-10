import RecoverForm from "@/components/customer/RecoverForm";
import ShopHeader from "@/components/shop/ShopHeader";

export const dynamic = "force-dynamic";

export default function RecuperarSenhaPage() {
  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="conta" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mb-6 mt-4 text-3xl font-bold">Recuperar senha</h1>
        <RecoverForm />
      </main>
    </div>
  );
}
