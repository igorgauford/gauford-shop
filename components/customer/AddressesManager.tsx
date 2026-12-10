"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatPhonePartial } from "@/lib/customers/phone";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

export interface Address {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  zip: string;
  street: string;
  number: string;
  extra: string | null;
  district: string | null;
  city: string;
  state: string;
  isDefault: boolean;
}

const EMPTY = {
  label: "Casa",
  recipientName: "",
  phone: "",
  zip: "",
  street: "",
  number: "",
  extra: "",
  district: "",
  city: "",
  state: "",
};

function maskZip(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export default function AddressesManager({
  initial,
  defaultName,
  defaultPhone,
}: {
  initial: Address[];
  defaultName: string;
  defaultPhone: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ ...EMPTY, recipientName: defaultName, phone: defaultPhone });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [cepNote, setCepNote] = useState("");

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function lookupCep(zipMasked: string) {
    const digits = zipMasked.replace(/\D/g, "");
    if (digits.length !== 8) return;
    setCepNote("Buscando o endereço pelo CEP…");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (data.erro) {
        setCepNote("CEP não encontrado — confira ou preencha manualmente.");
        return;
      }
      setForm((f) => ({
        ...f,
        street: data.logradouro || f.street,
        district: data.bairro || f.district,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
      setCepNote("Endereço preenchido pelo CEP — confira e complete o número.");
    } catch {
      setCepNote("Não foi possível buscar o CEP — preencha manualmente.");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    try {
      const path = editingId ? `/api/customer/addresses/${editingId}` : "/api/customer/addresses";
      const res = await fetch(path, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.message || "Algo deu errado.");
      setOk(editingId ? "Endereço atualizado." : "Endereço salvo.");
      setForm({ ...EMPTY, recipientName: defaultName, phone: defaultPhone });
      setEditingId(null);
      setCepNote("");
      router.refresh();
    } catch {
      setError("Não foi possível conectar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!confirm("Excluir este endereço?")) return;
    setBusy(true);
    try {
      await fetch(`/api/customer/addresses/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function makeDefault(id: number) {
    setBusy(true);
    try {
      await fetch(`/api/customer/addresses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function edit(a: Address) {
    setEditingId(a.id);
    setForm({
      label: a.label,
      recipientName: a.recipientName,
      phone: a.phone,
      zip: maskZip(a.zip),
      street: a.street,
      number: a.number,
      extra: a.extra || "",
      district: a.district || "",
      city: a.city,
      state: a.state,
    });
    setError("");
    setOk("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      {initial.length > 0 && (
        <div className="space-y-3">
          {initial.map((a) => (
            <div key={a.id} className="rounded-xl bg-white p-5 text-slate-900 shadow">
              <p className="font-bold text-[#0b1f3a]">
                {a.label} {a.isDefault && <span className="ml-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">padrão</span>}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {a.recipientName} · {a.phone}<br />
                {a.street}, {a.number}{a.extra ? ` — ${a.extra}` : ""}{a.district ? ` · ${a.district}` : ""}<br />
                {a.city}/{a.state} · CEP {maskZip(a.zip)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <button type="button" disabled={busy} onClick={() => edit(a)} className="rounded bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">Editar</button>
                {!a.isDefault && (
                  <button type="button" disabled={busy} onClick={() => makeDefault(a.id)} className="rounded bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">Tornar padrão</button>
                )}
                <button type="button" disabled={busy} onClick={() => remove(a.id)} className="rounded bg-red-50 px-3 py-1.5 font-semibold text-red-700">Excluir</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={save} className="space-y-3 rounded-xl bg-white p-6 text-slate-900 shadow">
        <h2 className="font-bold text-[#0b1f3a]">{editingId ? "Editar endereço" : "Novo endereço"}</h2>
        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {ok && <p className="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{ok}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Nome do endereço
            <input value={form.label} onChange={(e) => set("label", e.target.value)} placeholder="Casa, Trabalho…" className={inputCls} /></label>
          <label className="block text-sm font-medium">CEP
            <input inputMode="numeric" placeholder="00000-000" value={form.zip}
              onChange={(e) => { const v = maskZip(e.target.value); set("zip", v); }}
              onBlur={() => lookupCep(form.zip)} className={inputCls} /></label>
        </div>
        {cepNote && <p className="text-xs text-slate-500">{cepNote}</p>}
        <label className="block text-sm font-medium">Quem recebe (nome completo)
          <input value={form.recipientName} onChange={(e) => set("recipientName", e.target.value)} required className={inputCls} /></label>
        <label className="block text-sm font-medium">Telefone de contato
          <input inputMode="tel" placeholder="(81) 99999-9999" value={form.phone}
            onChange={(e) => set("phone", formatPhonePartial(e.target.value))} required className={inputCls} /></label>
        <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
          <label className="block text-sm font-medium">Rua / avenida
            <input value={form.street} onChange={(e) => set("street", e.target.value)} required className={inputCls} /></label>
          <label className="block text-sm font-medium">Número
            <input value={form.number} onChange={(e) => set("number", e.target.value)} required className={inputCls} /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Complemento (opcional)
            <input value={form.extra} onChange={(e) => set("extra", e.target.value)} className={inputCls} /></label>
          <label className="block text-sm font-medium">Bairro
            <input value={form.district} onChange={(e) => set("district", e.target.value)} className={inputCls} /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_80px]">
          <label className="block text-sm font-medium">Cidade
            <input value={form.city} onChange={(e) => set("city", e.target.value)} required className={inputCls} /></label>
          <label className="block text-sm font-medium">UF
            <input maxLength={2} value={form.state} onChange={(e) => set("state", e.target.value.toUpperCase())} required className={inputCls} /></label>
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="rounded bg-amber-500 px-4 py-2 font-bold text-[#0b1f3a] disabled:opacity-60">
            {editingId ? "Salvar alterações" : "Salvar endereço"}
          </button>
          {editingId && (
            <button type="button" disabled={busy} onClick={() => { setEditingId(null); setForm({ ...EMPTY, recipientName: defaultName, phone: defaultPhone }); }}
              className="rounded bg-slate-100 px-4 py-2 font-semibold text-slate-700">Cancelar</button>
          )}
        </div>
      </form>
    </div>
  );
}
