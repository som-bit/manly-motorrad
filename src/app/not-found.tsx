import Link from "next/link";

export default function NotFound() {
  return <main id="main-content" className="not-found-page" tabIndex={-1}><p className="eyebrow">404 / PART NOT FOUND</p><h1>This part took<br /><span>a different turn.</span></h1><p>We couldn’t find that page. Explore the catalog to find your next detail.</p><Link className="primary-link" href="/catalog">Back to catalog <span aria-hidden="true">→</span></Link></main>;
}
