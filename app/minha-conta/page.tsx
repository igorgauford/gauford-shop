import Link from "next/link";

import AuthForms from "@/components/customer/AuthForms";
import CompleteProfileForm from "@/components/customer/CompleteProfileForm";
import SecuritySection from "@/components/customer/SecuritySection";
import { maskPhoneBr } from "@/lib/customers/phone";
import ShopHeader from "@/components/shop/ShopHeader";
import { getValidCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { isGoogleConfigured } from "@/lib/customers/google";

export const dynamic = "force-dynamic";

const AUTH_MESSAGES: Record<string, string> = {
  "google-off": "O login com Google não está disponível no momento.",
  "google-state": "A confirmação do Google expirou. Tente de novo.",
  "google-falhou": "Não foi possível confirmar sua conta Google. Tente de novo.",
  "google-outra-conta": "Esta conta Google já está vinculada a outra conta Gauford.",
  "google-ja-existe":
    "Já existe uma conta Gauford com o e-mail desta conta Google. Entre com sua senha e vincule o Google em Segurança e Login — as contas nunca são juntadas automaticamente.",
  "google-sem-conta":
    "Não há conta Gauford com o e-mail desta conta Google. Crie sua conta primeiro (o cadastro pede CPF, nascimento, celular e pergunta secreta) e depois vincule o Google em Segurança e Login.",
  "google-vinculado": "Conta Google vinculada com sucesso!",
  "apple-off": "O login com Apple ainda não está disponível.",
  "apple-state": "A confirmação da Apple expirou. Tente de novo.",
  "apple-falhou": "Não foi possível confirmar sua conta Apple. Tente de novo.",
  "apple-outra-conta": "Esta conta Apple já está vinculada a outra conta Gauford.",
  "apple-ja-existe":
    "Já existe uma conta Gauford com o e-mail desta conta Apple. Entre com sua senha e vincule a Apple em Segurança e Login — as contas nunca são juntadas automaticamente.",
  "apple-sem-conta":
    "Não há conta Gauford com o e-mail desta conta Apple. Crie sua conta primeiro (o cadastro pede CPF, nascimento, celular e pergunta secreta) e depois vincule a Apple em Segurança e Login.",
  "apple-vinculado": "Conta Apple vinculada com sucesso!",
};

export default async function MinhaContaPage({
  searchParams,
}: {
  searchParams: { erro?: string; ok?: string };
}) {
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
        {(searchParams.erro || searchParams.ok) && (
          <p
            className={`mt-4 max-w-md rounded px-4 py-3 text-sm font-medium ${
              searchParams.ok
                ? "bg-emerald-100 text-emerald-900"
                : "bg-red-100 text-red-900"
            }`}
          >
            {AUTH_MESSAGES[searchParams.ok || searchParams.erro || ""] ||
              "Algo deu errado. Tente de novo."}
          </p>
        )}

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
                href="/minha-conta/enderecos"
                className="rounded bg-slate-100 px-4 py-2 font-semibold text-slate-700"
              >
                📍 Meus endereços
              </Link>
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
            <AuthForms googleEnabled={isGoogleConfigured()} />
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
