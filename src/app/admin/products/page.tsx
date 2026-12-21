import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/account/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { OwnerProductsList } from "@/features/owner/owner-products-list";
import { StatePanel } from "@/components/storefront-state";
import { readServerSession } from "@/lib/api/session";
import { readOwnerProducts } from "@/lib/api/owner-products-server";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Products", robots: noIndex };
export const dynamic = "force-dynamic";

const loginUrl = "/login?next=%2Fadmin%2Fproducts";

export default async function OwnerProductsPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect(loginUrl);
  if (session.status !== "authenticated") return <AuthShell guestLink={false} title="Products" intro="Sign in to manage the catalogue."><SessionServiceError /></AuthShell>;
  if (session.user.role !== "owner") return <AuthShell guestLink={false} title="Products" intro="Manage the catalogue."><AccessDenied /></AuthShell>;
  const result = await readOwnerProducts(1);
  if (result.status === "guest") redirect(loginUrl);
  return <AuthShell variant="workshop" eyebrow="WORKSHOP" title="Products" intro="Photos, details and stock for every part, published or not.">
    <SessionBoundary owner>
      <div className="owner-toolbar">
        <Link className="primary-link" href="/admin/products/new">Add product</Link>
        <Link className="auth-text-link" href="/admin">Back to workshop</Link>
      </div>
      {result.status === "ready" && result.data.products.length > 0 && <OwnerProductsList products={result.data.products} />}
      {result.status === "ready" && result.data.products.length === 0 && <StatePanel headingLevel={2} title="No products yet." description="Add the first part: a name and category make a draft, then add photos and details." />}
      {result.status === "denied" && <AccessDenied />}
      {(result.status === "unavailable" || result.status === "not-found") && <StatePanel error headingLevel={2} title="We can’t load your products right now." description="The workshop service didn’t answer. Reload the page to try again." />}
    </SessionBoundary>
  </AuthShell>;
}
