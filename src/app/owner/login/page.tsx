import { AuthShell } from "@/features/account/auth-shell";
import { AccountForm } from "@/features/account/account-forms";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Owner sign-in", robots: noIndex };
export default function OwnerLoginPage() {
  return <AuthShell eyebrow="WORKSHOP ACCESS" title="Behind the details." intro="Sign in with the workshop owner account to enter the admin area."><AccountForm kind="owner" /></AuthShell>;
}
