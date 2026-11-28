import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Sign in | Manly Motorrad" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; loggedOut?: string }> }) {
  const query = await searchParams;
  return <AuthShell title="Back for the details." intro="Sign in to manage your profile. The parts catalogue is always open to guests."><AccountForm kind="login" next={typeof query.next === "string" ? query.next : undefined} loggedOut={query.loggedOut === "1"} /></AuthShell>;
}
