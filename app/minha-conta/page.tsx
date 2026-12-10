import Link from "next/link";

import AuthForms from "@/components/customer/AuthForms";
import CompleteProfileForm from "@/components/customer/CompleteProfileForm";
import SecuritySection from "@/components/customer/SecuritySection";
import { maskPhoneBr } from "@/lib/customers/phone";
import ShopHeader from "@/components/shop/ShopHeader";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MinhaContaPage() {
  const session = await getValidCustomerSession();
  const customer = session
    ? await db.customer.findUnique({ where: { id: session.customerId } })
    : null;
  const identities = customer
    ? await db.socialIdentity.findMany({
        where: { customerId: customer.id },
        select: { provider: true },
      })
    : [];

  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader active="conta" />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">Minha conta</h1>

        {customer ? (
          <div className="max-w-md">
          <div className="mt-6 rounded-xl bg-white p-6 text-slate-900 shadow">
            <p className="text-lg font-semibold">{customer.name}</p>
            <p className="mt-1 text-sm text-slate-500">{customer.email}</p>
            {customer.phone && (
              <p className="text-sm text-slate-500">{customer.phone}</p>
            )}
            <p className="mt-1 text-xs text-slate-400">
              Cliente desde {customer.createdAt.toLocaleDateString("pt-BR")}
            </p>
            {(!customer.cpfHmac || !customer.secretAnswerHash) && (
              <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4">
                <p className="font-semibold text-amber-900">
                  Complete seu cadastro
                </p>
                <p className="mb-3 mt-1 text-sm text-amber-800">
                  Falta completar seus dados de segurança (CPF, data de
                  nascimento e pergunta secreta). Eles confirmam sua
                  identidade e permitem recuperar sua conta.
                </p>
                <CompleteProfileForm
                  hasCpf={!!customer.cpfHmac}
                  hasSecret={!!customer.secretAnswerHash}
                  hasPhone={!!customer.phone}
                />
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/meus-pedidos"
                className="rounded bg-amber-500 px-4 py-2 font-semibold text-[#0b1f3a]"
              >
                Ver meus pedidos
              </Link>
              <form action="/api/customer/logout" method="post">
                <button
                  type="submit"
                  className="rounded bg-slate-100 px-4 py-2 font-semibold text-slate-700"
                >
                  Sair
                </button>
              </form>
            </div>
          </div>
          <SecuritySection
            email={customer.email}
            phoneMasked={customer.phone ? maskPhoneBr(customer.phone) : null}
            secretQuestion={customer.secretQuestion}
            passwordChangedAt={
              customer.passwordChangedAt
                ? customer.passwordChangedAt.toLocaleDateString("pt-BR")
                : null
            }
            memberSince={customer.createdAt.toLocaleDateString("pt-BR")}
            googleLinked={identities.some((i) => i.provider === "google")}
            appleLinked={identities.some((i) => i.provider === "apple")}
          />
          </div>
        ) : (
          <div className="mt-6">
            <AuthForms />
            <p className="mx-auto mt-4 max-w-md text-center text-sm text-slate-300">
              Com uma conta você acompanha seus pedidos e o rastreio das
              entregas em um só lugar.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
