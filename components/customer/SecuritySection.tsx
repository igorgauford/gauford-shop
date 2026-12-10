"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatPhonePartial } from "@/lib/customers/phone";
import { SECRET_QUESTIONS } from "@/lib/customers/secret";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

function Feedback({ error, ok }: { error: string; ok: string }) {
  return (
    <>
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{ok}</p>}
    </>
  );
}

async function postJson(path: string, payload: Record<string, string>) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export default function SecuritySection({
  email,
  phoneMasked,
  secretQuestion,
  passwordChangedAt,
  memberSince,
  googleLinked,
  appleLinked,
}: {
  email: string;
  phoneMasked: string | null;
  secretQuestion: string | null;
  passwordChangedAt: string | null;
  memberSince: string;
  googleLinked: boolean;
  appleLinked: boolean;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwOk, setPwOk] = useState("");
  const [secError, setSecError] = useState("");
  const [secOk, setSecOk] = useState("");
  const [phError, setPhError] = useState("");
  const [phOk, setPhOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [linkOk, setLinkOk] = useState("");

  async function unlinkGoogle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setLinkError("");
    setLinkOk("");
    try {
      const { res, data } = await postJson("/api/customer/security/unlink", {
        currentPassword: String(f.get("currentPassword") || ""),
        provider: "google",
      });
      if (!res.ok) return setLinkError(data.message || "Algo deu errado.");
      setLinkOk("Conta Google desvinculada.");
      router.refresh();
    } catch {
      setLinkError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setPwError("");
    setPwOk("");
    try {
      const { res, data } = await postJson("/api/customer/security/password", {
        currentPassword: String(f.get("currentPassword") || ""),
        newPassword: String(f.get("newPassword") || ""),
        confirmPassword: String(f.get("confirmPassword") || ""),
      });
      if (!res.ok) return setPwError(data.message || "Algo deu errado.");
      setPwOk("Senha alterada. As outras sessões foram encerradas.");
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch {
      setPwError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function changeSecret(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setSecError("");
    setSecOk("");
    try {
      const { res, data } = await postJson("/api/customer/security/secret", {
        currentPassword: String(f.get("currentPassword") || ""),
        secretQuestion: String(f.get("secretQuestion") || ""),
        secretAnswer: String(f.get("secretAnswer") || ""),
      });
      if (!res.ok) return setSecError(data.message || "Algo deu errado.");
      setSecOk("Pergunta secreta atualizada.");
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch {
      setSecError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function changePhone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setPhError("");
    setPhOk("");
    try {
      const f = new FormData(e.currentTarget);
      const { res, data } = await postJson("/api/customer/security/phone", {
        currentPassword: String(f.get("currentPassword") || ""),
        phone,
      });
      if (!res.ok) return setPhError(data.message || "Algo deu errado.");
      setPhOk("Celular atualizado.");
      setPhone("");
      router.refresh();
    } catch {
      setPhError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function logoutAll() {
    if (!confirm("Encerrar todas as sessões? Você precisará entrar de novo neste aparelho também.")) return;
    setBusy(true);
    try {
      await postJson("/api/customer/security/logout-all", {});
    } finally {
      router.refresh();
    }
  }

  return (
    <section className="mt-6 rounded-xl bg-white p-5 text-slate-900 shadow">
      <h2 className="text-lg font-bold text-[#0b1f3a]">🔒 Segurança e Login</h2>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-2"><dt className="font-medium text-slate-500">E-mail de login:</dt><dd>{email}</dd></div>
        <div className="flex gap-2"><dt className="font-medium text-slate-500">Celular cadastrado:</dt><dd>{phoneMasked || "não informado"}</dd></div>
        <div className="flex gap-2"><dt className="font-medium text-slate-500">Cliente desde:</dt><dd>{memberSince}</dd></div>
        <div className="flex gap-2"><dt className="font-medium text-slate-500">Senha:</dt><dd>{passwordChangedAt ? `alterada em ${passwordChangedAt}` : "ainda não foi trocada"}</dd></div>
      </dl>

      <div className="mt-4 rounded bg-slate-50 px-3 py-2 text-sm">
        <p className="font-medium text-[#0b1f3a]">Formas de entrar</p>
        <ul className="mt-1 space-y-0.5 text-slate-600">
          <li>✅ E-mail e senha</li>
          <li>{googleLinked ? "✅ Google (vinculado)" : "⏳ Google (não vinculado)"}</li>
          <li>{appleLinked ? "✅" : "⏳"} Apple {appleLinked ? "(vinculada)" : "(em breve)"}</li>
        </ul>
      </div>

      <div className="mt-6 space-y-8">
        <form onSubmit={changePassword} className="space-y-3">
          <h3 className="font-bold text-[#0b1f3a]">Trocar minha senha</h3>
          <Feedback error={pwError} ok={pwOk} />
          <label className="block text-sm font-medium">Senha atual
            <input name="currentPassword" type="password" required className={inputCls} /></label>
          <label className="block text-sm font-medium">Nova senha (mínimo 8 caracteres)
            <input name="newPassword" type="password" required minLength={8} className={inputCls} /></label>
          <label className="block text-sm font-medium">Confirmar nova senha
            <input name="confirmPassword" type="password" required minLength={8} className={inputCls} /></label>
          <button type="submit" disabled={busy} className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            Alterar senha
          </button>
        </form>

        <div className="space-y-3">
          <h3 className="font-bold text-[#0b1f3a]">Contas vinculadas</h3>
          <Feedback error={linkError} ok={linkOk} />
          {googleLinked ? (
            <form onSubmit={unlinkGoogle} className="space-y-3">
              <p className="text-sm text-slate-500">Sua conta Google está vinculada: você pode entrar com ela na tela de login.</p>
              <label className="block text-sm font-medium">Senha atual (para desvincular)
                <input name="currentPassword" type="password" required className={inputCls} /></label>
              <button type="submit" disabled={busy} className="rounded border border-red-300 px-4 py-2 font-bold text-red-700 disabled:opacity-60">
                Desvincular Google
              </button>
            </form>
          ) : (
            <div>
              <p className="text-sm text-slate-500">Vincule sua conta Google para entrar sem digitar a senha. O vínculo nunca junta duas contas Gauford automaticamente.</p>
              <a href="/api/customer/auth/google/start?mode=link" className="mt-2 inline-block rounded border border-slate-300 px-4 py-2 font-semibold text-slate-700">
                Vincular minha conta Google
              </a>
            </div>
          )}
        </div>

        <form onSubmit={changeSecret} className="space-y-3">
          <h3 className="font-bold text-[#0b1f3a]">Pergunta secreta de recuperação</h3>
          {secretQuestion && (
            <p className="text-sm text-slate-500">Atual: <span className="font-medium text-slate-700">{secretQuestion}</span></p>
          )}
          <Feedback error={secError} ok={secOk} />
          <label className="block text-sm font-medium">Nova pergunta
            <select name="secretQuestion" required className={inputCls} defaultValue="">
              <option value="" disabled>Escolha uma pergunta…</option>
              {SECRET_QUESTIONS.map((q) => (<option key={q} value={q}>{q}</option>))}
            </select></label>
          <label className="block text-sm font-medium">Nova resposta
            <input name="secretAnswer" required minLength={3} className={inputCls} /></label>
          <label className="block text-sm font-medium">Senha atual (para confirmar)
            <input name="currentPassword" type="password" required className={inputCls} /></label>
          <button type="submit" disabled={busy} className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            Salvar pergunta
          </button>
        </form>

        <form onSubmit={changePhone} className="space-y-3">
          <h3 className="font-bold text-[#0b1f3a]">Trocar celular cadastrado</h3>
          <Feedback error={phError} ok={phOk} />
          <label className="block text-sm font-medium">Novo celular
            <input inputMode="tel" placeholder="(81) 99999-9999" value={phone}
              onChange={(e) => setPhone(formatPhonePartial(e.target.value))} className={inputCls} /></label>
          <label className="block text-sm font-medium">Senha atual (para confirmar)
            <input name="currentPassword" type="password" required className={inputCls} /></label>
          <button type="submit" disabled={busy} className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            Salvar celular
          </button>
        </form>

        <div>
          <h3 className="font-bold text-[#0b1f3a]">Sessões</h3>
          <p className="mt-1 text-sm text-slate-500">
            Encerra o acesso em todos os aparelhos, incluindo este. Útil se
            você perdeu o celular ou desconfia que alguém entrou na sua conta.
          </p>
          <button type="button" disabled={busy} onClick={logoutAll}
            className="mt-2 rounded border border-red-300 px-4 py-2 font-bold text-red-700 disabled:opacity-60">
            Encerrar todas as sessões
          </button>
        </div>
      </div>
    </section>
  );
}
