import AccessDenied from "@/components/admin/AccessDenied";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { setTicketStatus } from "@/lib/support/actions";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Aberto",
  ANSWERED: "Respondido",
  CLOSED: "Fechado",
};

export default async function SupportAdminPage() {
  const session = getAdminSession();
  if (!session || !can(session.role, "ATENDIMENTO")) return <AccessDenied />;

  const tickets = await db.supportTicket.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#0b1f3a]">Atendimento</h1>
      <div className="rounded-xl bg-white p-5 shadow">
        {tickets.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma mensagem de suporte ainda. As mensagens enviadas pelo
            formulário da página /suporte aparecem aqui.
          </p>
        ) : (
          <ul className="divide-y">
            {tickets.map((t) => (
              <li key={t.id} className="py-3">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      t.status === "OPEN"
                        ? "bg-red-100 text-red-700"
                        : t.status === "ANSWERED"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {STATUS_LABEL[t.status]}
                  </span>
                  <span className="font-medium">{t.name}</span>
                  <span className="text-slate-500">{t.email}</span>
                  <span className="text-slate-400">
                    {t.createdAt.toLocaleString("pt-BR")}
                  </span>
                  <span className="ml-auto flex gap-2">
                    {t.status !== "ANSWERED" && (
                      <form action={setTicketStatus}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="status" value="ANSWERED" />
                        <button type="submit" className="text-amber-700 underline">
                          Marcar respondido
                        </button>
                      </form>
                    )}
                    {t.status !== "CLOSED" && (
                      <form action={setTicketStatus}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="status" value="CLOSED" />
                        <button type="submit" className="text-slate-600 underline">
                          Fechar
                        </button>
                      </form>
                    )}
                  </span>
                </div>
                {t.subject && (
                  <p className="mt-1 text-sm font-medium">{t.subject}</p>
                )}
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                  {t.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Responda o cliente pelo e-mail dele e marque o chamado como respondido
        aqui.
      </p>
    </div>
  );
}
