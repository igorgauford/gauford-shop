"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

export default function AuthForms() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(path: string, payload: Record<string, string>) {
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
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            submit("/api/customer/register", {
              name: String(f.get("name") || ""),
              email: String(f.get("email") || ""),
              phone: String(f.get("phone") || ""),
              password: String(f.get("password") || ""),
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
            Telefone/WhatsApp (opcional)
            <input name="phone" className={inputCls} />
          </label>
          <label className="block text-sm font-medium">
            Senha (mínimo 6 caracteres)
            <input
              name="password"
              type="password"
              required
              minLength={6}
              className={inputCls}
            />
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
