import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { LoadingRows } from "@/components/storefront-state";
import { readServerSession } from "@/lib/auth-server";

export async function WorkshopOrdersShell({ title, next, children }: { title: string; next: string; children: ReactNode }) {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=" + encodeURIComponent(next));
  return <main id="main-content" className="shopping-page workshop workshop-orders" tabIndex={-1}>
    <nav className="storefront-actions" aria-label="Workshop navigation">
      <Link className="shopping-back" href="/admin">Workshop dashboard</Link>
      {next !== "/admin/orders" && <Link className="shopping-back" href="/admin/orders">All orders</Link>}
    </nav>
    <header className="shopping-heading"><p className="eyebrow"><span className="accent-line" />Workshop</p><h1>{title}</h1></header>
    {session.status !== "authenticated" ? <SessionServiceError /> : session.user.role !== "owner" ? <AccessDenied />
      : <SessionBoundary owner next={next} fallback={<LoadingRows label="Checking workshop access" />}>{children}</SessionBoundary>}
  </main>;
}
