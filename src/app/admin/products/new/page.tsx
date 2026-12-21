import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/account/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { OwnerProductCreate } from "@/features/owner/owner-product-create";
import { readServerSession } from "@/lib/api/session";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Add product", robots: noIndex };
export const dynamic = "force-dynamic";

export default async function AddProductPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=%2Fadmin%2Fproducts%2Fnew");
  return <AuthShell variant="workshop" eyebrow="WORKSHOP ACCESS" title="Add the next part." intro="Start with a name and category. Photos, specs and fitment come next; the part stays a draft until you publish it.">
    {session.status === "error" ? <SessionServiceError /> : session.status === "authenticated" && (session.user.role !== "owner" ? <AccessDenied /> : <SessionBoundary owner>
      <OwnerProductCreate />
      <Link className="auth-text-link" href="/admin/products">Back to products</Link>
    </SessionBoundary>)}
  </AuthShell>;
}
