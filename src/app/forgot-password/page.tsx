import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";

export const metadata = { title: "Password recovery | Manly Motorrad" };
export default function ForgotPasswordPage() {
  return <AuthShell title="Reset your password." intro="Enter your account email and we’ll send reset instructions."><AccountForm kind="forgot" /></AuthShell>;
}
