import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Create account", robots: noIndex };
export default function SignupPage() {
  return <AuthShell title="Create an account." intro="You need one to order a part or request a custom one. It takes a minute."><AccountForm kind="signup" /></AuthShell>;
}
