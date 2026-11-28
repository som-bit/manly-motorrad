import Link from "next/link";
import { AccountNavigation } from "@/components/auth-session";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Manly Motorrad home">
        <span className="brand-icon" aria-hidden="true">M<span>M</span></span>
        <span>MANLY <strong>MOTORRAD</strong></span>
      </Link>
      <AccountNavigation />
    </header>
  );
}

export function SiteFooter() {
  return <footer><Link href="/">MANLY MOTORRAD</Link><span>{process.env.CATALOG_MODE === "api" ? "Parts catalog" : "Catalog preview"} · Confirm compatibility before ordering</span></footer>;
}

export function CatalogNotice({ preview = false }: { preview?: boolean }) {
  return <aside className="collection-notice">Product photos are credited to their creators. Confirm model year and variant fitment with Manly Motorrad before ordering.{preview && <> Cards marked <strong>Sample</strong> are illustrative and have unverified fitment.</>}</aside>;
}
