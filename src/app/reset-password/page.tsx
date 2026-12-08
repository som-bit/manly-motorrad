import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";

export const metadata = { title: "Reset password | Manly Motorrad", referrer: "no-referrer" as const };
export default function ResetPasswordPage() {
  return <AuthShell title="Choose a new password." intro="After the reset, sign in again on each device."><AccountForm kind="reset" /></AuthShell>;
}
