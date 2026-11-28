import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { AccessDenied, LogoutButton, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { readServerSession } from "@/lib/auth-server";

export const metadata = { title: "Workshop admin | Manly Motorrad" };
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=%2Fadmin");
  return <AuthShell eyebrow="WORKSHOP ACCESS" title="The owner’s workshop." intro="Your dedicated entry to Manly Motorrad administration.">
    {session.status === "error" ? <SessionServiceError /> : session.status === "authenticated" && (session.user.role !== "owner" ? <AccessDenied /> : <SessionBoundary owner><section className="admin-entry"><p className="eyebrow">OWNER ACCOUNT</p><h2>Welcome to the workshop.</h2><p>Signed in as {session.user.fullname}.</p><p>Add a part with its details and photo to the customer catalogue.</p><Link className="primary-link" href="/admin/products/new">Add product <span aria-hidden="true">→</span></Link><Link className="auth-text-link" href="/account">Manage my profile</Link><Link className="auth-text-link" href="/catalog">View the public catalogue</Link><LogoutButton /></section></SessionBoundary>)}
  </AuthShell>;
}
