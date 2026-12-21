import Script from "next/script";
import { analyticsDomain } from "@/lib/analytics";

/** Loads Plausible only when NEXT_PUBLIC_ANALYTICS_DOMAIN is set; otherwise renders nothing. */
export function Analytics() {
  if (!analyticsDomain) return null;
  return <Script defer data-domain={analyticsDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive" />;
}
