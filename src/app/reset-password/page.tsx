import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Reset password | Manly Motorrad", referrer: "no-referrer" as const };
export default function ResetPasswordPage() {
  return <AuthShell title="A fresh start." intro="Choose a new password. After resetting, sign in again on each device."><AccountForm kind="reset" /></AuthShell>;
}
