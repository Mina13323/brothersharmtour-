import AdminShell from "@/components/admin/AdminShell";
import { getSession } from "@/lib/auth";

/**
 * Admin layout — a server component. It reads the (already server-verified)
 * session so the shell can label the signed-in account, but every admin page
 * ALSO calls requireAdmin() itself and every /api/admin route re-checks the
 * session: the layout is presentation, not the security boundary.
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin CMS",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <AdminShell
      adminEmail={session ? (session.isAdmin ? session.email || "Admin" : session.name) : null}
      isAdmin={session?.isAdmin ?? false}
      permissions={session?.permissions ?? []}
    >
      {children}
    </AdminShell>
  );
}
