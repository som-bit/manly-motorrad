import { redirect } from "next/navigation";
import { AuthShell } from "@/features/account/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { WorkshopDashboard } from "@/features/owner/workshop-dashboard";
import { readServerSession } from "@/lib/api/session";
import { readOwnerDashboard } from "@/lib/api/owner-dashboard";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop dashboard", robots: noIndex };
export const dynamic = "force-dynamic";

const loginUrl = "/login?next=%2Fadmin";

export default async function AdminPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect(loginUrl);
  if (session.status !== "authenticated") {
    return <AuthShell guestLink={false} title="Workshop dashboard" intro="Sign in to manage the Manly Motorrad catalogue."><SessionServiceError /></AuthShell>;
  }
  if (session.user.role !== "owner") {
    return <AuthShell guestLink={false} title="Workshop dashboard" intro="Manage the Manly Motorrad catalogue."><AccessDenied /></AuthShell>;
  }
  const dashboard = await readOwnerDashboard();
  if (dashboard.status === "guest") redirect(loginUrl);
  if (dashboard.status === "denied") {
    return <AuthShell guestLink={false} title="Workshop dashboard" intro="Manage the Manly Motorrad catalogue."><AccessDenied /></AuthShell>;
  }
  return <main id="main-content" tabIndex={-1}>
    <SessionBoundary owner>
      <WorkshopDashboard data={dashboard.status === "ready" ? dashboard.data : null} />
    </SessionBoundary>
  </main>;
}
