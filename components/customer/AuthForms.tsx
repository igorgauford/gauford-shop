"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import SecretQuestionFields from "@/components/customer/SecretQuestionFields";
import { formatCpfPartial, isValidCpf } from "@/lib/customers/cpf";
import { formatPhonePartial } from "@/lib/customers/phone";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

export default function AuthForms({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  async function submit(
    path: string,
    payload: Record<string, string | boolean>,
  ) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Algo deu errado. Tente de novo.");
        return;
      }
      router.refresh();
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-white p-6 text-slate-900 shadow">
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab("login")}
          className={`rounded px-3 py-2 text-sm font-semibold ${
            tab === "login"
              ? "bg-[#0b1f3a] text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={() => setTab("register")}
          className={`rounded px-3 py-2 text-sm font-semibold ${
            tab === "register"
              ? "bg-[#0b1f3a] text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Criar conta
        </button>
      </div>

      {error && (
        <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {tab === "login" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            submit("/api/customer/login", {
              email: String(f.get("email") || ""),
              password: String(f.get("password") || ""),
            });
          }}
          className="space-y-3"
        >
          <label className="block text-sm font-medium">
            E-mail
            <input name="email" type="email" required className={inputCls} />
          </label>
          <label className="block text-sm font-medium">
            Senha
            <input name="password" type="password" required className={inputCls} />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
          >
            {busy ? "Entrando…" : "Entrar"}
          </button>
          <p className="text-center text-sm">
            <Link href="/recuperar-senha" className="font-medium text-[#0b1f3a] underline">
              Esqueceu sua senha?
            </Link>
          </p>
          {googleEnabled && (
            <>
              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">ou</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <a
                href="/api/customer/auth/google/start?mode=login"
                className="flex w-full items-center justify-center gap-2 rounded border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white font-black text-[#4285F4]">G</span>
                Entrar com Google
              </a>
            </>
          )}
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const password = String(f.get("password") || "");
            const confirmPassword = String(f.get("confirmPassword") || "");
            if (!isValidCpf(cpf)) {
              setError("CPF inválido. Confira os números e tente de novo.");
              return;
            }
            if (password !== confirmPassword) {
              setError("A confirmação de senha não confere.");
              return;
            }
            submit("/api/customer/register", {
              name: String(f.get("name") || ""),
              email: String(f.get("email") || ""),
              cpf,
              birthDate: String(f.get("birthDate") || ""),
              password,
              confirmPassword,
              acceptedTerms: f.get("acceptedTerms") === "on",
              acceptedPrivacy: f.get("acceptedPrivacy") === "on",
              phone,
              secretQuestion: String(f.get("secretQuestion") || ""),
              secretAnswer: String(f.get("secretAnswer") || ""),
            });
          }}
          className="space-y-3"
        >
          <label className="block text-sm font-medium">
            Nome completo
            <input name="name" required className={inputCls} />
          </label>
          <label className="block text-sm font-medium">
            E-mail
            <input name="email" type="email" required className={inputCls} />
          </label>
          <label className="block text-sm font-medium">
            CPF
            <input
              name="cpf"
              required
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpfPartial(e.target.value))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            Celular (WhatsApp)
            <input
              required
              inputMode="tel"
              placeholder="(81) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(formatPhonePartial(e.target.value))}
              className={inputCls}
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              É para este número que enviamos o código de recuperação por SMS.
            </span>
          </label>
          <label className="block text-sm font-medium">
            Data de nascimento
            <input name="birthDate" type="date" required className={inputCls} />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Usamos CPF e nascimento para confirmar sua identidade, evitar
              contas duplicadas e recuperar seu acesso com segurança. Nunca
              para publicidade.
            </span>
          </label>
          <label className="block text-sm font-medium">
            Senha (mínimo 8 caracteres)
            <input
              name="password"
              type="password"
              required
              minLength={8}
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            Confirmar senha
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              className={inputCls}
            />
          </label>
          <SecretQuestionFields />
          <label className="flex items-start gap-2 text-sm">
            <input name="acceptedTerms" type="checkbox" required className="mt-0.5 h-4 w-4" />
            <span>
              Li e aceito os{" "}
              <Link href="/termos" className="font-medium text-[#0b1f3a] underline" target="_blank">
                Termos de Uso
              </Link>
              .
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input name="acceptedPrivacy" type="checkbox" required className="mt-0.5 h-4 w-4" />
            <span>
              Li e aceito a{" "}
              <Link href="/privacidade" className="font-medium text-[#0b1f3a] underline" target="_blank">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
          >
            {busy ? "Criando…" : "Criar minha conta"}
          </button>
        </form>
      )}
    </div>
  );
}
