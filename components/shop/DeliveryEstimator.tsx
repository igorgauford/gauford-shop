"use client";

import { useEffect, useState } from "react";

import { estimateForProduct } from "@/lib/delivery/actions";

function maskCep(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/**
 * Calculadora de prazo na página do produto: o cliente digita o CEP e o
 * prazo é calculado pela postagem do fornecedor + transporte até a região.
 */
export default function DeliveryEstimator({ productId }: { productId: number }) {
  const [cep, setCep] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function calc(value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 8) {
      setError("Digite um CEP válido com 8 números.");
      setResult(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const r = await estimateForProduct(productId, digits);
      if (r.ok) {
        setResult(r.message);
        try {
          localStorage.setItem("gauford_cep", digits);
        } catch {}
      } else {
        setError(r.message);
        setResult(null);
      }
    } catch {
      setError("Não foi possível calcular agora. Tente de novo.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gauford_cep");
      if (saved && saved.length === 8) {
        setCep(maskCep(saved));
        void calc(saved);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-medium text-slate-700">
        Calcule o prazo de entrega
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={cep}
          onChange={(e) => setCep(maskCep(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void calc(cep);
            }
          }}
          inputMode="numeric"
          placeholder="Seu CEP (ex.: 54753-460)"
          className="w-44 rounded border border-slate-300 px-3 py-2 text-sm"
          aria-label="Seu CEP"
        />
        <button
          type="button"
          onClick={() => void calc(cep)}
          disabled={loading}
          className="rounded bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#123058] disabled:opacity-60"
        >
          {loading ? "Calculando…" : "Calcular"}
        </button>
      </div>
      {result && (
        <p className="mt-2 text-sm text-slate-700">
          Chega <strong>{result}</strong> após a confirmação do pagamento.
          Frete grátis.
        </p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {!result && !error && (
        <p className="mt-2 text-xs text-slate-500">
          O prazo é calculado pela postagem do fornecedor e pelo transporte
          até a sua região, em dias úteis.
        </p>
      )}
    </div>
  );
}
