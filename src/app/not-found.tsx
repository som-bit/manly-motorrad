import Link from "next/link";

export default function NotFound() {
  return <main id="main-content" className="not-found-page" tabIndex={-1}><p className="eyebrow">404</p><h1>No part at this address.</h1><p>The link may be old, or the part has been retired.</p><Link className="primary-link" href="/catalog">See all parts <span aria-hidden="true">→</span></Link></main>;
}
