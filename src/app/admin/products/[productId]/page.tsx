import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/features/account/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { OwnerProductEditor } from "@/features/owner/owner-product-editor";
import { StatePanel } from "@/components/storefront-state";
import { readServerSession } from "@/lib/api/session";
import { readOwnerProduct } from "@/lib/api/owner-products-server";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Edit product", robots: noIndex };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const loginUrl = `/login?next=${encodeURIComponent(`/admin/products/${productId}`)}`;
  const session = await readServerSession();
  if (session.status === "guest") redirect(loginUrl);
  if (session.status !== "authenticated") return <AuthShell guestLink={false} title="Edit product" intro="Sign in to edit the catalogue."><SessionServiceError /></AuthShell>;
  if (session.user.role !== "owner") return <AuthShell guestLink={false} title="Edit product" intro="Edit the catalogue."><AccessDenied /></AuthShell>;
  const result = await readOwnerProduct(productId);
  if (result.status === "guest") redirect(loginUrl);
  if (result.status === "not-found") notFound();
  return <main id="main-content" className="page owner-product-page" tabIndex={-1}>
    <Link className="shopping-back" href="/admin/products">All products</Link>
    {result.status !== "ready" && <h1>Edit product</h1>}
    <SessionBoundary owner>
      {result.status === "ready" && <OwnerProductEditor initial={result.data} />}
      {result.status === "denied" && <AccessDenied />}
      {result.status === "unavailable" && <StatePanel error title="We can’t load this product right now." description="The workshop service didn’t answer. Reload the page to try again." />}
    </SessionBoundary>
  </main>;
}
