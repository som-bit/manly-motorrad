import Link from "next/link";
import { AccountNavigation } from "@/components/auth-session";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Manly Motorrad home">
        Manly <strong>Motorrad</strong>
      </Link>
      <AccountNavigation />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="footer-brand" href="/">Manly <strong>Motorrad</strong></Link>
      <div className="footer-meta">
        <p className="footer-tagline">Carbon fibre parts for classic motorcycles.</p>
        <address className="footer-details">
          <span>GSTIN [GSTIN]</span>
          <span>[WORKSHOP CITY], India</span>
          <span>[CONTACT EMAIL]</span>
        </address>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link href="/catalog">{process.env.CATALOG_MODE === "api" ? "Parts catalog" : "Catalog preview"}</Link>
        </nav>
      </div>
    </footer>
  );
}

export function CatalogNotice({ preview = false }: { preview?: boolean }) {
  return <p className="collection-notice glass">Tell us your bike’s year and variant before you order. We’d rather check than guess.{preview && <> Parts marked <strong>Sample</strong> are for illustration; their fitment isn’t checked.</>}</p>;
}
