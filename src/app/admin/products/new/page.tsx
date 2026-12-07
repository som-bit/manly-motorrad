import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { readServerSession } from "@/lib/auth-server";
import { AddProductForm } from "@/components/add-product-form";

export const metadata = { title: "Add product | Manly Motorrad" };
export const dynamic = "force-dynamic";

export default async function AddProductPage() {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=%2Fadmin%2Fproducts%2Fnew");
  return <AuthShell variant="workshop" eyebrow="WORKSHOP ACCESS" title="Add the next detail." intro="Publish a part to the customer catalogue with its details and photo.">
    {session.status === "error" ? <SessionServiceError /> : session.status === "authenticated" && (session.user.role !== "owner" ? <AccessDenied /> : <SessionBoundary owner><AddProductForm /></SessionBoundary>)}
  </AuthShell>;
}
