import { saveSupplier } from "@/lib/suppliers/actions";
import type { Supplier } from "@prisma/client";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";
const labelCls = "block text-sm font-medium text-slate-700";

function centsToReais(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export default function SupplierForm({
  supplier,
}: {
  supplier?: Supplier | null;
}) {
  const s = supplier ?? null;
  return (
    <form
      action={saveSupplier}
      className="max-w-2xl rounded-xl bg-white p-6 shadow"
    >
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Nome do fornecedor *
          <input
            name="name"
            required
            defaultValue={s?.name ?? ""}
            className={inputCls}
            placeholder="Ex.: Mercado Livre"
          />
        </label>
        <label className={labelCls}>
          Tipo
          <select
            name="kind"
            defaultValue={s?.kind ?? "MARKETPLACE"}
            className={inputCls}
          >
            <option value="MARKETPLACE">Marketplace</option>
            <option value="DIRECT">Direto</option>
            <option value="PARTNER">Parceiro</option>
          </select>
        </label>
        <label className={labelCls}>
          Modo de integração
          <select
            name="integrationMode"
            defaultValue={s?.integrationMode ?? "MANUAL"}
            className={inputCls}
          >
            <option value="AFFILIATE">Afiliado</option>
            <option value="MANUAL">Manual (fila de processamento)</option>
            <option value="API_CATALOG">API — catálogo</option>
            <option value="API_FULL">API — completa</option>
          </select>
        </label>
        <label className={labelCls}>
          URL base / endpoints
          <input
            name="baseUrl"
            defaultValue={s?.baseUrl ?? ""}
            className={inputCls}
            placeholder="https://..."
          />
        </label>
        <label className={labelCls}>
          Margem padrão do fornecedor (%)
          <input
            name="marginPercent"
            inputMode="decimal"
            defaultValue={
              s?.marginPercent !== null && s?.marginPercent !== undefined
                ? String(s.marginPercent).replace(".", ",")
                : ""
            }
            className={inputCls}
            placeholder="Ex.: 25"
          />
        </label>
        <label className={labelCls}>
          Taxa fixa por pedido (R$)
          <input
            name="fixedFee"
            inputMode="decimal"
            defaultValue={centsToReais(s?.fixedFeeCents)}
            className={inputCls}
            placeholder="Ex.: 5,00"
          />
        </label>
        <label className={labelCls}>
          Dias úteis para postar (despacho)
          <input
            name="dispatchDays"
            type="number"
            min={0}
            max={30}
            defaultValue={s?.dispatchDays ?? 2}
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          UF de onde despacha (origem)
          <select
            name="originUf"
            defaultValue={s?.originUf ?? "SP"}
            className={inputCls}
          >
            {[
              "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT",
              "PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP",
              "TO",
            ].map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
            <option value="EX">EX — Internacional</option>
          </select>
        </label>
      </div>
      <label className={`${labelCls} mt-4`}>
        Credenciais (token/chave de API)
        <textarea
          name="credentials"
          rows={3}
          className={inputCls}
          placeholder={
            s?.credentialsEnc
              ? "•••••••• salvas — deixe em branco para manter"
              : "Cole aqui o token/chave. Fica criptografado no banco."
          }
        />
      </label>
      <label className={`${labelCls} mt-4`}>
        Regras e observações
        <textarea
          name="notes"
          rows={3}
          defaultValue={s?.notes ?? ""}
          className={inputCls}
          placeholder="Regras individuais deste fornecedor..."
        />
      </label>
      <label className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          name="active"
          defaultChecked={s?.active ?? false}
          className="h-4 w-4"
        />
        Integração ativa
      </label>
      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          className="rounded bg-[#0b1f3a] px-5 py-2 font-semibold text-white hover:bg-[#123058]"
        >
          {s ? "Salvar alterações" : "Cadastrar fornecedor"}
        </button>
      </div>
    </form>
  );
}
