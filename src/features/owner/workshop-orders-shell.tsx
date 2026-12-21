import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AccessDenied, SessionBoundary, SessionServiceError } from "@/components/auth-session";
import { LoadingRows } from "@/components/storefront-state";
import { readServerSession } from "@/lib/api/session";

// Workshop sections shown in the navigation of every screen that uses this shell.
const workshopSections = [
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/custom-orders", label: "Production" },
  { href: "/admin/invoices", label: "Invoices" },
  { href: "/admin/after-sales", label: "After-sales" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/site-content", label: "Site content" },
  { href: "/admin/settings/shipping", label: "Shipping" },
] as const;

export async function WorkshopOrdersShell({ title, next, children }: { title: string; next: string; children: ReactNode }) {
  const session = await readServerSession();
  if (session.status === "guest") redirect("/login?next=" + encodeURIComponent(next));
  const owner = session.status === "authenticated" && session.user.role === "owner";
  return <main id="main-content" className="shopping-page workshop workshop-orders" tabIndex={-1}>
    {owner && <nav className="storefront-actions" aria-label="Workshop navigation">
      <Link className="shopping-back" href="/admin">Workshop dashboard</Link>
      {workshopSections.map(({ href, label }) => <Link key={href} className="shopping-back" href={href}
        aria-current={next === href || next.startsWith(href + "/") ? "page" : undefined}>{label}</Link>)}
    </nav>}
    <header className="shopping-heading"><p className="eyebrow">Workshop</p><h1>{title}</h1></header>
    {session.status !== "authenticated" ? <SessionServiceError /> : session.user.role !== "owner" ? <AccessDenied />
      : <SessionBoundary owner next={next} fallback={<LoadingRows label="Checking workshop access" />}>{children}</SessionBoundary>}
  </main>;
}
