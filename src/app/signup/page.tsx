import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Create account | Manly Motorrad" };
export default function SignupPage() {
  return <AuthShell title="Make it yours." intro="Create a customer account and keep your profile ready for your next visit."><AccountForm kind="signup" /></AuthShell>;
}
