import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Password recovery | Manly Motorrad" };
export default function ForgotPasswordPage() {
  return <AuthShell title="Find your way back." intro="Enter your account email to request password reset instructions."><AccountForm kind="forgot" /></AuthShell>;
}
