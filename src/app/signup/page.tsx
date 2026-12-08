import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Create account | Manly Motorrad" };
export default function SignupPage() {
  return <AuthShell title="Create an account." intro="You need one to order a part or request a custom one. It takes a minute."><AccountForm kind="signup" /></AuthShell>;
}
