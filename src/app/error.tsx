"use client";

import Link from "next/link";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/api/browser";
import { business } from "@/data/business";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return <main id="main-content" className="store-page-error" tabIndex={-1}>
    <StatePanel error headingLevel={1} title="Something broke on our side." description="Try the page again. If it keeps failing, the parts list still works." actions={
      <>
        <Button onClick={() => { logBrowserEvent("ui.route_retry"); reset(); }}>Try again</Button>
        <Button asChild variant="outline"><Link href="/catalog">See all parts</Link></Button>
      </>
    } />
    <p className="field-help">Need help with an order? Write to <a href={`mailto:${business.supportEmail}`}>{business.supportEmail}</a> or call <a href={`tel:${business.phoneTel}`}>{business.phoneDisplay}</a>.</p>
  </main>;
}
