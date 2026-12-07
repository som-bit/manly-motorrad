"use client";

import Link from "next/link";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/browser-api";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return <main id="main-content" className="store-page-error" tabIndex={-1}>
    <StatePanel error headingLevel={1} title="This page couldn’t load" description="Try loading it again, or return to the parts catalog." actions={
      <>
        <Button onClick={() => { logBrowserEvent("ui.route_retry"); reset(); }}>Try again</Button>
        <Button asChild variant="outline"><Link href="/catalog">Browse parts</Link></Button>
      </>
    } />
  </main>;
}
