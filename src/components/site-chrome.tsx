import Image from "next/image";
import Link from "next/link";
import { AccountNavigation } from "@/components/auth-session";
import { siteContent } from "@/data/site-content";
import { readStoreContact } from "@/lib/api/store-settings";

// The only image from public/ the storefront uses (CLAUDE.md "Content"). 524×410, trimmed from manly-logo.png.
const logo = { src: "/brand/manly-logo-mark.png", width: 524, height: 410 };

function LogoMark({ priority = false }: { priority?: boolean }) {
  return <Image className="logo-mark" src={logo.src} width={logo.width} height={logo.height} alt="" priority={priority} sizes="64px" />;
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Manly Motorrad home">
        <LogoMark priority />
        <span aria-hidden="true">Manly <strong>Motorrad</strong></span>
      </Link>
      <AccountNavigation />
    </header>
  );
}

export async function SiteFooter() {
  const { footer } = siteContent;
  const contact = await readStoreContact();
  return (
    <footer className="site-footer">
      <Link className="footer-brand" href="/" aria-label="Manly Motorrad home">
        <LogoMark />
        <span aria-hidden="true">Manly <strong>Motorrad</strong></span>
      </Link>
      <div className="footer-meta">
        <p className="footer-tagline">{footer.tagline}</p>
        <address className="footer-details">
          <span>{footer.gstin ? `GSTIN ${footer.gstin}` : "GSTIN coming soon"}</span>
          <span>{footer.location}</span>
          {contact?.supportEmail ? <a href={`mailto:${contact.supportEmail}`}>{contact.supportEmail}</a> : <span>Contact coming soon</span>}
        </address>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link href="/catalog">Parts catalog</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/refund-policy">Refunds</Link>
          <Link href="/shipping-policy">Shipping</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}

export function CatalogNotice() {
  return <p className="collection-notice glass">Tell us your bike’s year and variant before you order. We’d rather check than guess.</p>;
}
