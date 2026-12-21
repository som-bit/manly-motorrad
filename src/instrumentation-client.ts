import * as Sentry from "@sentry/nextjs";

// Browser error tracking. Off unless NEXT_PUBLIC_SENTRY_DSN is set. No performance tracing, no session
// replay and no default PII, so nothing about a customer leaves the browser except the error itself.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({ dsn, tracesSampleRate: 0 });
}

export const onRouterTransitionStart = dsn ? Sentry.captureRouterTransitionStart : () => undefined;
