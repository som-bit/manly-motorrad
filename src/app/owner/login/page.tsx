import { AuthShell } from "@/components/auth-shell";
import { AccountForm } from "@/components/account-forms";

export const metadata = { title: "Owner sign-in | Manly Motorrad" };
export default function OwnerLoginPage() {
  return <AuthShell eyebrow="WORKSHOP ACCESS" title="Behind the details." intro="Sign in with the workshop owner account to enter the admin area."><AccountForm kind="owner" /></AuthShell>;
}
