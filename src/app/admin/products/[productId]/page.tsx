import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { OwnerProductEditor } from "@/components/owner-product-editor";
import { StatePanel } from "@/components/storefront-state";
import { readServerSession } from "@/lib/auth-server";
import { readOwnerProduct } from "@/lib/owner-products-server";

export const metadata = { title: "Edit product | Manly Motorrad" };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const loginUrl = `/login?next=${encodeURIComponent(`/admin/products/${productId}`)}`;
  const session = await readServerSession();
  if (session.status === "guest") redirect(loginUrl);
  if (session.status !== "authenticated") return <AuthShell title="Edit product" intro="Sign in to edit the catalogue."><SessionServiceError /></AuthShell>;
  if (session.user.role !== "owner") return <AuthShell title="Edit product" intro="Edit the catalogue."><AccessDenied /></AuthShell>;
  const result = await readOwnerProduct(productId);
  if (result.status === "guest") redirect(loginUrl);
  if (result.status === "not-found") notFound();
  return <main id="main-content" className="page owner-product-page" tabIndex={-1}>
    <Link className="shopping-back" href="/admin/products">All products</Link>
    <h1>{result.status === "ready" ? result.data.name || "Untitled draft" : "Edit product"}</h1>
    <SessionBoundary owner>
      {result.status === "ready" && <OwnerProductEditor initial={result.data} />}
      {result.status === "denied" && <AccessDenied />}
      {result.status === "unavailable" && <StatePanel error title="We can’t load this product right now." description="The workshop service didn’t answer. Reload the page to try again." />}
    </SessionBoundary>
  </main>;
}
