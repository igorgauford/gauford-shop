import { saveProduct } from "@/lib/catalog/actions";
import type {
  Category,
  MarketplaceProduct,
  ProductImage,
  Supplier,
} from "@prisma/client";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

function reais(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

function specsToText(specs: unknown): string {
  if (!specs || typeof specs !== "object") return "";
  return Object.entries(specs as Record<string, string>)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

function variantsToText(variants: unknown): string {
  if (!Array.isArray(variants)) return "";
  return variants
    .filter((v): v is string => typeof v === "string")
    .join(", ");
}

export default function ProductForm({
  product,
  suppliers,
  categories,
  images,
}: {
  product?: MarketplaceProduct | null;
  suppliers: Supplier[];
  categories: Category[];
  images?: ProductImage[];
}) {
  const p = product;
  return (
    <form
      action={saveProduct}
      className="grid gap-4 rounded-xl bg-white p-5 shadow sm:grid-cols-2"
    >
      {p && <input type="hidden" name="id" value={p.id} />}
      <label className="block text-sm font-medium sm:col-span-2">
        Título do produto *
        <input name="title" required defaultValue={p?.title || ""} className={inputCls} />
      </label>
      <label className="block text-sm font-medium">
        Fornecedor *
        <select name="supplierId" required className={inputCls} defaultValue={p?.supplierId || ""}>
          <option value="" disabled>
            Selecione…
          </option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Categoria
        <select name="categoryId" className={inputCls} defaultValue={p?.categoryId || ""}>
          <option value="">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Link do produto no fornecedor *
        <input
          name="sourceUrl"
          type="url"
          required
          defaultValue={p?.sourceUrl || ""}
          className={inputCls}
          placeholder="https://…"
        />
      </label>
      <label className="block text-sm font-medium">
        Código no fornecedor (opcional)
        <input
          name="supplierProductId"
          defaultValue={p?.supplierProductId || ""}
          className={inputCls}
        />
      </label>
      <label className="block text-sm font-medium">
        SKU interno {p ? "" : "(vazio = gera automático)"}
        <input name="sku" defaultValue={p?.sku || ""} className={inputCls} disabled={!!p} />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Descrição
        <textarea name="description" rows={3} defaultValue={p?.description || ""} className={inputCls} />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        URL da imagem principal
        <input name="imageUrl" type="url" defaultValue={p?.imageUrl || ""} className={inputCls} placeholder="https://…" />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        URL do vídeo do produto (opcional — aparece como primeiro item da galeria)
        <input name="videoUrl" type="url" defaultValue={p?.videoUrl || ""} className={inputCls} placeholder="https://…" />
      </label>
      <label className="block text-sm font-medium">
        Marca
        <input name="brand" defaultValue={p?.brand || ""} className={inputCls} placeholder="Ex.: Samsung" />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Galeria de imagens (uma URL por linha, na ordem de exibição)
        <textarea
          name="gallery"
          rows={3}
          defaultValue={(images || []).map((i) => i.url).join("\n")}
          className={inputCls}
          placeholder="https://…"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Nome da variação (o que o cliente escolhe: Tamanho, Voltagem, Tipo…)
        <input
          name="variantName"
          defaultValue={p?.variantName || ""}
          className={inputCls}
          placeholder="Ex.: Tamanho — vazio = Tamanho"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Tamanhos (separados por vírgula)
        <input
          name="variants"
          defaultValue={variantsToText(p?.variants)}
          className={inputCls}
          placeholder="Ex.: PP, P, M, G, GG — vazio = produto sem tamanhos"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Cores (separadas por vírgula)
        <input
          name="colors"
          defaultValue={variantsToText(p?.colors)}
          className={inputCls}
          placeholder="Ex.: Preto, Branco, Azul — vazio = produto sem cores"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Fotos por opção (JSON — a galeria mostra a foto da cor/modelo clicado)
        <textarea
          name="optionImages"
          rows={3}
          defaultValue={
            p?.optionImages ? JSON.stringify(p.optionImages) : ""
          }
          className={inputCls}
          placeholder='{"variants": {"Preto": "https://…"}, "colors": {"Azul": "https://…"}}'
        />
      </label>
      <label className="block text-sm font-medium">
        Grupo/tipo (organização na loja — ex.: Teclados, Monitores)
        <input
          name="groupLabel"
          defaultValue={p?.groupLabel || ""}
          className={inputCls}
          placeholder="Produtos do mesmo grupo aparecem juntos na categoria"
        />
      </label>
      <label className="block text-sm font-medium">
        Ordem do grupo na categoria
        <input
          name="groupOrder"
          type="number"
          defaultValue={p?.groupOrder ?? 999}
          className={inputCls}
          placeholder="Menor = aparece antes (padrão 999)"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Especificações (uma por linha, no formato “Chave: Valor”)
        <textarea
          name="specs"
          rows={4}
          defaultValue={specsToText(p?.specs)}
          className={inputCls}
          placeholder={"Ex.:\nVoltagem: 110V\nGarantia: 12 meses"}
        />
      </label>
      <label className="block text-sm font-medium">
        Custo no fornecedor (R$) *
        <input name="cost" required inputMode="decimal" defaultValue={reais(p?.costCents)} className={inputCls} placeholder="0,00" />
      </label>
      <label className="block text-sm font-medium">
        Frete do fornecedor (R$)
        <input name="shipping" inputMode="decimal" defaultValue={reais(p?.shippingCents)} className={inputCls} placeholder="0,00" />
      </label>
      <label className="block text-sm font-medium">
        Preço de venda (R$) *
        <input name="salePrice" required inputMode="decimal" defaultValue={reais(p?.salePriceCents)} className={inputCls} placeholder="0,00" />
      </label>
      <label className="block text-sm font-medium">
        Margem desejada do produto (%) — opcional
        <input name="marginPercent" inputMode="decimal" defaultValue={p?.marginPercent != null ? String(p.marginPercent).replace(".", ",") : ""} className={inputCls} placeholder="Vazio = categoria/fornecedor/global" />
      </label>
      <label className="block text-sm font-medium">
        Situação
        <select name="status" className={inputCls} defaultValue={p?.status || "DRAFT"}>
          <option value="DRAFT">Rascunho</option>
          <option value="ACTIVE">Ativo (na vitrine)</option>
          <option value="PAUSED">Pausado</option>
          <option value="OUT_OF_STOCK">Sem estoque</option>
          <option value="ARCHIVED">Arquivado</option>
        </select>
      </label>
      <label className="block text-sm font-medium">
        Estoque (vazio = não controlado)
        <input name="stock" type="number" min={0} defaultValue={p?.stock ?? ""} className={inputCls} />
      </label>
      <label className="block text-sm font-medium">
        Prazo estimado (dias)
        <input name="estimatedDays" type="number" min={0} defaultValue={p?.estimatedDays ?? ""} className={inputCls} />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
        <input type="checkbox" name="featured" defaultChecked={p?.featured} className="h-4 w-4" />
        Produto em destaque (aparece em Tesouros)
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="rounded bg-[#0b1f3a] px-5 py-2 font-semibold text-white hover:bg-[#123058]"
        >
          {p ? "Salvar alterações" : "Cadastrar produto"}
        </button>
      </div>
    </form>
  );
}
