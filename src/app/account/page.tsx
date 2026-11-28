import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { ProfileForm } from "@/components/account-forms";
import { SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { readServerSession } from "@/lib/auth-server";

export const metadata = { title: "My account | Manly Motorrad" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=%2Faccount");
  return <AuthShell eyebrow="MY ACCOUNT" title="Your riding details." intro="Keep your name and contact details up to date.">
    {session.status === "error" ? <SessionServiceError /> : session.status === "authenticated" && <SessionBoundary><ProfileForm key={session.user.id} user={session.user} /></SessionBoundary>}
  </AuthShell>;
}
