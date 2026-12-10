"use client";

import Link from "next/link";
import { useState } from "react";

import { formatCpfPartial } from "@/lib/customers/cpf";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

/**
 * Recuperação de senha no próprio site, em 3 passos:
 * 1) CPF + data de nascimento → 2) pergunta secreta → 3) nova senha.
 * O servidor confere tudo de novo no passo final.
 */
export default function RecoverForm() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(path: string, payload: Record<string, string>) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { res, data } = await post("/api/customer/recover/start", {
        cpf,
        birthDate,
      });
      if (!res.ok) {
        setError(data.message || "Algo deu errado. Tente de novo.");
        return;
      }
      setQuestion(String(data.question || ""));
      setStep(2);
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    const f = new FormData(e.currentTarget as HTMLFormElement);
    const newPassword = String(f.get("newPassword") || "");
    const confirmPassword = String(f.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
      setError("A confirmação de senha não confere.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { res, data } = await post("/api/customer/recover/reset", {
        cpf,
        birthDate,
        answer,
        newPassword,
        confirmPassword,
      });
      if (!res.ok) {
        setError(data.message || "Algo deu errado. Tente de novo.");
        return;
      }
      setStep(4);
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-white p-6 text-slate-900 shadow">
      <h2 className="mb-1 text-lg font-bold text-[#0b1f3a]">
        Recuperar minha senha
      </h2>
      <p className="mb-4 text-sm text-slate-500">
        Confirme sua identidade com CPF, data de nascimento e a sua
        pergunta secreta.
      </p>

      {error && (
        <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {step === 1 && (
        <form onSubmit={start} className="space-y-3">
          <label className="block text-sm font-medium">
            CPF
            <input
              required
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpfPartial(e.target.value))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            Data de nascimento
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className={inputCls}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
          >
            {busy ? "Conferindo…" : "Continuar"}
          </button>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            setStep(3);
          }}
          className="space-y-3"
        >
          <div>
            <p className="text-sm font-medium">Sua pergunta secreta:</p>
            <p className="mt-1 rounded bg-slate-50 px-3 py-2 text-sm font-semibold text-[#0b1f3a]">
              {question}
            </p>
          </div>
          <label className="block text-sm font-medium">
            Resposta
            <input
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className={inputCls}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
          >
            Continuar
          </button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={reset} className="space-y-3">
          <label className="block text-sm font-medium">
            Nova senha (mínimo 8 caracteres)
            <input
              name="newPassword"
              type="password"
              required
              minLength={8}
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            Confirmar nova senha
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              className={inputCls}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
          >
            {busy ? "Alterando…" : "Alterar minha senha"}
          </button>
        </form>
      )}

      {step === 4 && (
        <div className="space-y-3 text-center">
          <p className="text-4xl">✅</p>
          <p className="font-semibold text-[#0b1f3a]">Senha alterada!</p>
          <p className="text-sm text-slate-500">
            Por segurança, todas as sessões antigas foram encerradas.
            Entre com a nova senha para continuar.
          </p>
          <Link
            href="/minha-conta"
            className="block rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]"
          >
            Ir para o login
          </Link>
        </div>
      )}
    </div>
  );
}
