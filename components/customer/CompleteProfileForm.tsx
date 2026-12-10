"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import SecretQuestionFields from "@/components/customer/SecretQuestionFields";
import { formatCpfPartial, isValidCpf } from "@/lib/customers/cpf";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

export default function CompleteProfileForm({
  hasCpf,
  hasSecret,
}: {
  hasCpf: boolean;
  hasSecret: boolean;
}) {
  const router = useRouter();
  const [cpf, setCpf] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!hasCpf && !isValidCpf(cpf)) {
      setError("CPF inválido. Confira os números e tente de novo.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/customer/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cpf: hasCpf ? "" : cpf,
          birthDate: String(f.get("birthDate") || ""),
          secretQuestion: String(f.get("secretQuestion") || ""),
          secretAnswer: String(f.get("secretAnswer") || ""),
        }),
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
    <form onSubmit={onSubmit} className="space-y-3">
      {error && (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
      {!hasCpf && (
        <>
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
            <input name="birthDate" type="date" required className={inputCls} />
          </label>
        </>
      )}
      {!hasSecret && <SecretQuestionFields />}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60"
      >
        {busy ? "Salvando…" : "Completar meu cadastro"}
      </button>
    </form>
  );
}
