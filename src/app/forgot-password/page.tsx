import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Password recovery", robots: noIndex };
export default function ForgotPasswordPage() {
  return <AuthShell title="Reset your password." intro="Enter your account email and we’ll send reset instructions."><AccountForm kind="forgot" /></AuthShell>;
}
