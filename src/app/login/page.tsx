import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Sign in", robots: noIndex };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; loggedOut?: string }> }) {
  const query = await searchParams;
  return <AuthShell title="Sign in." intro="For your cart, orders and custom work. You don’t need an account to look at parts."><AccountForm kind="login" next={typeof query.next === "string" ? query.next : undefined} loggedOut={query.loggedOut === "1"} /></AuthShell>;
}
