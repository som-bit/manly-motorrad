import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountPlaceholder, MyAccountShell } from "@/features/account/auth-shell";
import { AccountProfile } from "@/features/account/account-profile";
import { CustomerOnly } from "@/components/customer-resource";
import { SavedAddresses } from "@/features/account/saved-addresses";
import { SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { Button } from "@/components/ui/button";
import { readServerSession } from "@/lib/api/session";
import { checkoutAddressManager } from "@/lib/api/customer";
import { noIndex } from "@/lib/site";

export const metadata = { title: "My account", robots: noIndex };
export const dynamic = "force-dynamic";
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const returnToCheckout = (await searchParams).from === "checkout";
  const next = returnToCheckout ? checkoutAddressManager : "/account";
  const session = await readServerSession();
  if (session.status === "guest") redirect(`/login?next=${encodeURIComponent(next)}`);
  return <MyAccountShell>
    {session.status === "error" ? <SessionServiceError /> : session.status === "authenticated" && <SessionBoundary next={next} fallback={<AccountPlaceholder />}>
      <AccountProfile user={session.user}>
        <CustomerOnly next={next}>
          <div><Button asChild variant="outline"><Link href="/orders">My Orders</Link></Button></div>
          <SavedAddresses returnToCheckout={returnToCheckout} />
        </CustomerOnly>
      </AccountProfile>
    </SessionBoundary>}
  </MyAccountShell>;
}
