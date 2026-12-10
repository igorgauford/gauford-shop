import AdminShell from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = getAdminSession();
  // Sem sessão (página de login), renderiza sem a casca do painel.
  if (!session) return <>{children}</>;
  return (
    <AdminShell email={session.email} role={session.role}>
      {children}
    </AdminShell>
  );
}
