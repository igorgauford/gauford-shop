"use client";

import { useEffect, useMemo, useState } from "react";

import { estimateDelivery, formatEstimate } from "@/lib/delivery/estimate";

interface AddressLike {
  id: number;
  zip: string;
  isDefault: boolean;
}

interface ItemLike {
  dispatchDays: number;
  originUf: string;
}

/**
 * Mostra o prazo calculado pelo CEP do endereço selecionado no checkout.
 * Com itens de mais de um fornecedor, vale o maior prazo (e avisa que os
 * itens podem chegar em dias diferentes). Não expõe nomes de fornecedores.
 */
export default function CheckoutDelivery({
  addresses,
  items,
}: {
  addresses: AddressLike[];
  items: ItemLike[];
}) {
  const [selectedId, setSelectedId] = useState<number | null>(
    () => addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null,
  );

  useEffect(() => {
    function onChange(e: Event) {
      const t = e.target as HTMLInputElement;
      if (t && t.name === "addressId") setSelectedId(Number(t.value));
    }
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, []);

  const view = useMemo(() => {
    const addr = addresses.find((a) => a.id === selectedId) ?? addresses[0];
    if (!addr || items.length === 0) return null;
    const ests = items
      .map((i) => estimateDelivery(i.dispatchDays, i.originUf, addr.zip))
      .filter((e): e is NonNullable<typeof e> => e !== null);
    if (ests.length === 0) return null;
    const minDays = Math.max(...ests.map((e) => e.minDays));
    const maxDays = Math.max(...ests.map((e) => e.maxDays));
    const base = ests.reduce((a, b) => (b.maxDays > a.maxDays ? b : a), ests[0]);
    const multi = new Set(items.map((i) => `${i.dispatchDays}|${i.originUf}`)).size > 1;
    return {
      text: formatEstimate({ ...base, minDays, maxDays }),
      multi,
      zip: addr.zip,
    };
  }, [addresses, items, selectedId]);

  if (!view) return null;
  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
      <p className="text-sm text-slate-700">
        <strong>Prazo de entrega para o CEP {view.zip}:</strong> chega{" "}
        <strong>{view.text}</strong> após a confirmação do pagamento. Frete
        grátis.
      </p>
      {view.multi && (
        <p className="mt-1 text-xs text-slate-500">
          Seu pedido tem itens de fornecedores diferentes e eles podem chegar
          em dias diferentes; o prazo acima é o do item mais demorado.
        </p>
      )}
    </div>
  );
}
