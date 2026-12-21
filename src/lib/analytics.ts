// Optional, privacy-friendly analytics (Plausible). Off unless NEXT_PUBLIC_ANALYTICS_DOMAIN is set.
// Page views come from the Plausible script itself. Events carry no personal data: no names, emails,
// phone numbers, addresses, order ids or cart contents; only the event name and a product slug.
export const analyticsDomain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN ?? "";

type AnalyticsEvent = "add_to_cart" | "checkout_started" | "purchase";
type Plausible = (name: string, options?: { props?: Record<string, string> }) => void;

export function trackEvent(name: AnalyticsEvent, props?: Record<string, string>) {
  if (!analyticsDomain || typeof window === "undefined") return;
  (window as unknown as { plausible?: Plausible }).plausible?.(name, props ? { props } : undefined);
}
