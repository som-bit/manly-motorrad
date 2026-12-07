import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountPlaceholder, MyAccountShell } from "@/components/auth-shell";
import { AccountProfile } from "@/components/account-profile";
import { CustomerOnly } from "@/components/customer-resource";
import { SavedAddresses } from "@/components/saved-addresses";
import { SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { Button } from "@/components/ui/button";
import { readServerSession } from "@/lib/auth-server";
import { checkoutAddressManager } from "@/lib/customer-api";

export const metadata = { title: "My account | Manly Motorrad" };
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
