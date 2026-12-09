import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Reset password", referrer: "no-referrer" as const, robots: noIndex };
export default function ResetPasswordPage() {
  return <AuthShell title="Choose a new password." intro="After the reset, sign in again on each device."><AccountForm kind="reset" /></AuthShell>;
}
