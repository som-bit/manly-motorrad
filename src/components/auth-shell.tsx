import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthShell({ eyebrow = "YOUR NEXT RIDE STARTS HERE", title, intro, variant, children }: {
  eyebrow?: string; title: string; intro: string; variant?: "workshop"; children: React.ReactNode;
}) {
  return <main id="main-content" className={variant === "workshop" ? "auth-page workshop workshop-auth" : "auth-page"} tabIndex={-1}>
    <div className="auth-intro"><p className="eyebrow"><span className="accent-line" />{eyebrow}</p><h1>{title}</h1><p>{intro}</p><Link className="auth-text-link" href="/catalog">← Explore parts as a guest</Link></div>
    <div className="auth-panel">{children}</div>
  </main>;
}

export function MyAccountShell({ children }: { children: React.ReactNode }) {
  return <main id="main-content" className="shopping-page my-account-page" tabIndex={-1}>
    <Link className="shopping-back" href="/catalog">← Browse parts</Link>
    <header className="shopping-heading"><p className="eyebrow"><span className="accent-line" />Your account</p><h1>My account</h1></header>
    {children}
  </main>;
}

export function AccountPlaceholder() {
  return <>
    <p className="sr-only" role="status">Loading your account</p>
    <div className="account-page-grid" aria-hidden="true">
      <div className="customer-surface grid gap-4">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-11 w-28" />
      </div>
      <div className="account-page-details">
        <div className="customer-surface grid gap-4">
          <Skeleton className="h-6 w-36" />
          <div className="customer-fields">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
          <Skeleton className="h-11 w-28" />
        </div>
        <div className="customer-surface grid gap-4">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  </>;
}
