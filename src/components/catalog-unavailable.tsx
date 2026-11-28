"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function CatalogUnavailable() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <section className="empty-results" aria-labelledby="unavailable-title"><h2 id="unavailable-title">Parts are temporarily unavailable.</h2><p>We couldn’t load the catalogue. Please try again.</p><button className="primary-link filter-submit" type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}>{pending ? "Retrying…" : "Retry"}</button><p role="status">{pending ? "Loading parts…" : ""}</p></section>;
}
