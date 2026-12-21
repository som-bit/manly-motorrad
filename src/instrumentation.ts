import * as Sentry from "@sentry/nextjs";

// Server error tracking (route handlers, server components). Off unless NEXT_PUBLIC_SENTRY_DSN is set.
export function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (dsn) Sentry.init({ dsn, tracesSampleRate: 0 });
}

export const onRequestError = process.env.NEXT_PUBLIC_SENTRY_DSN ? Sentry.captureRequestError : () => undefined;
