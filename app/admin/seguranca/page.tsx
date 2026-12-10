import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createAdminUser, toggleAdminUser } from "@/lib/admin-users/actions";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  ADMINISTRADOR: "Administrador",
  GERENTE: "Gerente",
  ATENDIMENTO: "Atendimento",
  OPERADOR: "Operador",
};

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm";

export default async function SecurityPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "SEGURANCA")) {
    return <AccessDenied />;
  }

  const [users, logs] = await Promise.all([
    db.adminUser.findMany({ orderBy: { createdAt: "asc" } }),
    db.adminAccessLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">
        Segurança e permissões
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Usuários do painel
          </h2>
          <p className="mb-3 text-sm text-slate-500">
            Além destes usuários, o administrador mestre (configurado no
            servidor) sempre tem acesso total.
          </p>
          {users.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum usuário cadastrado ainda.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {users.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{u.email}</p>
                    <p className="text-xs text-slate-500">
                      {ROLE_LABEL[u.role]} ·{" "}
                      {u.active ? "ativo" : "desativado"}
                    </p>
                  </div>
                  <form action={toggleAdminUser} className="ml-auto">
                    <input type="hidden" name="id" value={u.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={u.active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        u.active
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {u.active ? "Ativo" : "Inativo"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <form action={createAdminUser} className="mt-5 border-t pt-4">
            <h3 className="mb-2 text-sm font-semibold text-[#0b1f3a]">
              Novo usuário
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                E-mail
                <input name="email" type="email" required className={inputCls} />
              </label>
              <label className="block text-sm font-medium">
                Função
                <select name="role" className={inputCls} defaultValue="OPERADOR">
                  <option value="ADMINISTRADOR">Administrador</option>
                  <option value="GERENTE">Gerente</option>
                  <option value="ATENDIMENTO">Atendimento</option>
                  <option value="OPERADOR">Operador</option>
                </select>
              </label>
              <label className="block text-sm font-medium sm:col-span-2">
                Senha (mínimo 8 caracteres)
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  className={inputCls}
                  autoComplete="new-password"
                />
              </label>
            </div>
            <button
              type="submit"
              className="mt-3 rounded bg-[#0b1f3a] px-4 py-2 font-semibold text-white hover:bg-[#123058]"
            >
              Criar usuário
            </button>
          </form>
        </div>

        <div className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-[#0b1f3a]">
            Acessos recentes ao painel
          </h2>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum acesso registrado.</p>
          ) : (
            <ul className="divide-y text-sm">
              {logs.map((l) => (
                <li key={l.id} className="py-2">
                  <span
                    className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      l.success
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {l.success ? "OK" : "Falha"}
                  </span>
                  <span className="font-medium">{l.action}</span>{" "}
                  <span className="text-slate-500">
                    {l.email || "—"} · {l.path} ·{" "}
                    {l.createdAt.toLocaleString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-400">
            Tentativas de login (certas e erradas) e criação de usuários ficam
            registradas aqui.
          </p>
        </div>
      </div>
    </div>
  );
}
