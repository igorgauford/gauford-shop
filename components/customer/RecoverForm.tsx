"use client";

import Link from "next/link";
import { useState } from "react";

import { formatCpfPartial } from "@/lib/customers/cpf";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

type Step = "identify" | "choose" | "question" | "sms" | "password" | "done";

/**
 * Recuperação de senha no próprio site:
 * 1) CPF + data de nascimento → 2) escolher o método:
 *    pergunta secreta OU código por SMS para o celular cadastrado
 * 3) nova senha. O servidor confere tudo de novo no passo final.
 */
export default function RecoverForm() {
  const [step, setStep] = useState<Step>("identify");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [question, setQuestion] = useState("");
  const [smsAvailable, setSmsAvailable] = useState(false);
  const [phoneMasked, setPhoneMasked] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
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
    setInfo("");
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
      setSmsAvailable(Boolean(data.smsAvailable));
      setPhoneMasked(data.phoneMasked ? String(data.phoneMasked) : null);
      setStep(data.smsAvailable ? "choose" : "question");
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function sendCode() {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const { res, data } = await post("/api/customer/recover/sms/send", {
        cpf,
        birthDate,
      });
      if (!res.ok) {
        setError(data.message || "Não foi possível enviar o SMS.");
        return;
      }
      setInfo(`Código enviado para ${phoneMasked || "seu celular cadastrado"}. Ele vale por 10 minutos.`);
      setStep("sms");
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function finishWithQuestion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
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
      setStep("done");
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function finishWithSms(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const newPassword = String(f.get("newPassword") || "");
    const confirmPassword = String(f.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
      setError("A confirmação de senha não confere.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { res, data } = await post("/api/customer/recover/sms/verify", {
        cpf,
        birthDate,
        code,
        newPassword,
        confirmPassword,
      });
      if (!res.ok) {
        setError(data.message || "Algo deu errado. Tente de novo.");
        return;
      }
      setStep("done");
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const passwordFields = (
    <>
      <label className="block text-sm font-medium">
        Nova senha (mínimo 8 caracteres)
        <input name="newPassword" type="password" required minLength={8} className={inputCls} />
      </label>
      <label className="block text-sm font-medium">
        Confirmar nova senha
        <input name="confirmPassword" type="password" required minLength={8} className={inputCls} />
      </label>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-white p-6 text-slate-900 shadow">
      <h2 className="mb-1 text-lg font-bold text-[#0b1f3a]">Recuperar minha senha</h2>
      <p className="mb-4 text-sm text-slate-500">
        Confirme sua identidade com CPF e data de nascimento, e depois
        pela pergunta secreta ou por um código SMS no seu celular
        cadastrado.
      </p>

      {error && <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {info && <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}

      {step === "identify" && (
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
          <button type="submit" disabled={busy} className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            {busy ? "Conferindo…" : "Continuar"}
          </button>
        </form>
      )}

      {step === "choose" && (
        <div className="space-y-3">
          <p className="text-sm font-medium">Como você quer confirmar que é você?</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => sendCode()}
            className="w-full rounded border-2 border-amber-500 px-4 py-3 text-left disabled:opacity-60"
          >
            <span className="block font-bold text-[#0b1f3a]">📱 Código por SMS</span>
            <span className="text-sm text-slate-500">
              Enviar um código de 6 dígitos para {phoneMasked || "seu celular cadastrado"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => { setError(""); setStep("question"); }}
            className="w-full rounded border border-slate-300 px-4 py-3 text-left"
          >
            <span className="block font-bold text-[#0b1f3a]">🔑 Pergunta secreta</span>
            <span className="text-sm text-slate-500">Responder à pergunta que você cadastrou</span>
          </button>
        </div>
      )}

      {step === "question" && (
        <form
          onSubmit={(e) => { e.preventDefault(); setError(""); setStep("password"); }}
          className="space-y-3"
        >
          <div>
            <p className="text-sm font-medium">Sua pergunta secreta:</p>
            <p className="mt-1 rounded bg-slate-50 px-3 py-2 text-sm font-semibold text-[#0b1f3a]">{question}</p>
          </div>
          <label className="block text-sm font-medium">
            Resposta
            <input required value={answer} onChange={(e) => setAnswer(e.target.value)} className={inputCls} />
          </label>
          <button type="submit" className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]">
            Continuar
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={finishWithQuestion} className="space-y-3">
          {passwordFields}
          <button type="submit" disabled={busy} className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            {busy ? "Alterando…" : "Alterar minha senha"}
          </button>
        </form>
      )}

      {step === "sms" && (
        <form onSubmit={finishWithSms} className="space-y-3">
          <label className="block text-sm font-medium">
            Código de 6 dígitos do SMS
            <input
              required
              inputMode="numeric"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={inputCls}
            />
          </label>
          {passwordFields}
          <button type="submit" disabled={busy} className="w-full rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            {busy ? "Alterando…" : "Alterar minha senha"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => sendCode()}
            className="w-full text-sm font-medium text-[#0b1f3a] underline disabled:opacity-60"
          >
            Reenviar código
          </button>
        </form>
      )}

      {step === "done" && (
        <div className="space-y-3 text-center">
          <p className="text-4xl">✅</p>
          <p className="font-semibold text-[#0b1f3a]">Senha alterada!</p>
          <p className="text-sm text-slate-500">
            Por segurança, todas as sessões antigas foram encerradas.
            Entre com a nova senha para continuar.
          </p>
          <Link href="/minha-conta" className="block rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a]">
            Ir para o login
          </Link>
        </div>
      )}
    </div>
  );
}
