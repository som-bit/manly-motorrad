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
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { logBrowserEvent } from "@/lib/api/browser";
import { business } from "@/data/business";

/**
 * Shown only when the root layout itself fails, so it replaces the whole document: it brings its
 * own <html>, <body> and stylesheets, and has no header, footer or carbon surface.
 * Route-level failures use app/error.tsx instead.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { if (process.env.NEXT_PUBLIC_SENTRY_DSN) Sentry.captureException(error); }, [error]);
  return (
    <html lang="en" className="dark">
      <body>
        <title>Something broke | Manly Motorrad</title>
        <main id="main-content" className="store-page-error" tabIndex={-1}>
          <StatePanel error headingLevel={1} title="Something broke on our side." description="Try again. If it keeps failing, come back in a few minutes." actions={
            <>
              <Button onClick={() => { logBrowserEvent("ui.route_retry"); reset(); }}>Try again</Button>
              {/* A plain link: the app's router may be the part that failed. */}
              <Button asChild variant="outline"><a href="/catalog">See all parts</a></Button>
            </>
          } />
          <p className="field-help">Need help with an order? Write to <a href={`mailto:${business.supportEmail}`}>{business.supportEmail}</a> or call <a href={`tel:${business.phoneTel}`}>{business.phoneDisplay}</a>.</p>
        </main>
      </body>
    </html>
  );
}
