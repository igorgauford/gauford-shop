import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import {
  createCategory,
  setCategoryIcon,
  setCategoryMargin,
  setCategoryProductLimit,
  toggleCategory,
} from "@/lib/catalog/actions";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

export default async function CategoriesPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "CATEGORIAS")) return <AccessDenied />;

  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } }, parent: true },
  });
  const parents = categories.filter((c) => !c.parentId);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Categorias</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow">
          {categories.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma categoria ainda.</p>
          ) : (
            <ul className="divide-y text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <div>
                    <p className="font-medium">
                      {c.parentId ? "↳ " : ""}
                      {c.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      /loja?categoria={c.slug} · {c._count.products} produto(s)
                      {c.parent ? ` · subcategoria de ${c.parent.name}` : ""}
                    </p>
                  </div>
                  <form action={setCategoryIcon} className="ml-auto flex items-center gap-1">
                    <input
                      name="icon"
                      defaultValue={c.icon ?? ""}
                      placeholder="Ícone (caminho)"
                      title="Caminho do ícone da categoria — ex.: /categorias/pet-shop.png (vazio = sem ícone)"
                      className="w-44 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      Salvar
                    </button>
                  </form>
                  <form action={setCategoryMargin} className="flex items-center gap-1">
                    <input
                      name="marginPercent"
                      inputMode="decimal"
                      defaultValue={c.marginPercent != null ? String(c.marginPercent).replace(".", ",") : ""}
                      placeholder="Margem %"
                      title="Margem desejada da categoria (%) — vazio = fornecedor/global"
                      className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      Salvar
                    </button>
                  </form>
                  <form action={setCategoryProductLimit} className="flex items-center gap-1">
                    <input
                      name="productLimit"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={c.productLimit ?? ""}
                      placeholder="Limite produtos"
                      title="Limite de produtos da categoria — vazio = sem limite específico"
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      Salvar
                    </button>
                  </form>
                  <form action={toggleCategory}>
                    <input type="hidden" name="id" value={c.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={c.active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        c.active
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {c.active ? "Ativa" : "Inativa"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          action={createCategory}
          className="h-fit rounded-xl bg-white p-5 shadow"
        >
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">Nova categoria</h2>
          <label className="block text-sm font-medium">
            Nome
            <input name="name" required className={inputCls} placeholder="Ex.: Eletrônicos" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Margem desejada (%) — opcional
            <input name="marginPercent" inputMode="decimal" className={inputCls} placeholder="Vazio = fornecedor/global" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Ícone (caminho) — opcional
            <input name="icon" className={inputCls} placeholder="Ex.: /categorias/pet-shop.png" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Limite de produtos — opcional
            <input name="productLimit" type="number" min="0" step="1" className={inputCls} placeholder="Vazio = sem limite específico" />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Categoria pai (vazio = categoria principal)
            <select name="parentId" className={inputCls} defaultValue="">
              <option value="">Nenhuma (principal)</option>
              {parents.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="mt-3 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white hover:bg-[#123058]"
          >
            Criar categoria
          </button>
        </form>
      </div>
    </div>
  );
}
