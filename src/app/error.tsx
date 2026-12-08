"use client";

import Link from "next/link";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/api/browser";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return <main id="main-content" className="store-page-error" tabIndex={-1}>
    <StatePanel error headingLevel={1} title="Something broke on our side." description="Try the page again. If it keeps failing, the parts list still works." actions={
      <>
        <Button onClick={() => { logBrowserEvent("ui.route_retry"); reset(); }}>Try again</Button>
        <Button asChild variant="outline"><Link href="/catalog">See all parts</Link></Button>
      </>
    } />
  </main>;
}
