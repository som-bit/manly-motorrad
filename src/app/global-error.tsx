"use client";

import "./globals.css";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/layout.css";
import "@/styles/features.css";
import "@/styles/utilities.css";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/api/browser";

/**
 * Shown only when the root layout itself fails, so it replaces the whole document: it brings its
 * own <html>, <body> and stylesheets, and has no header, footer or carbon surface.
 * Route-level failures use app/error.tsx instead.
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" className="dark">
      <body>
        <title>Something broke | Manly Motorrad</title>
        <main id="main-content" className="store-page-error" tabIndex={-1}>
          <StatePanel error headingLevel={1} title="Something broke on our side." description="Try again. If it keeps failing, come back in a few minutes." actions={
            <>
              <Button onClick={() => { logBrowserEvent("ui.route_retry"); retry(); }}>Try again</Button>
              {/* A plain link: the app's router may be the part that failed. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <Button asChild variant="outline"><a href="/catalog">See all parts</a></Button>
            </>
          } />
        </main>
      </body>
    </html>
  );
}
