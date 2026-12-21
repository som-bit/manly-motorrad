# Manly Motorrad storefront

Next.js 16 (App Router, React 19, TypeScript, Tailwind) storefront for Manly Motorrad's carbon fibre motorcycle parts. It talks to the Express API in the separate `manly_motorrad_backend` repository through a same-origin proxy. Project rules live in `CLAUDE.md` and `docs/architecture.md`.

## Run it locally

1. Start the backend (default `http://127.0.0.1:8004`, see its README).
2. `npm install`
3. `cp .env.example .env.local` and fill it in. `.env.example` lists every variable the app reads.
4. `npm run dev -- -p 3015`, then open <http://localhost:3015>.

Checks before you open a pull request:

```bash
npx tsc --noEmit        # types
npm run lint            # eslint (includes the layer rules)
npm run build           # production build (needs the required env vars)
npm run e2e             # Playwright, see below
node --test scripts/checkout-quote.test.mjs
```

## Environment

Production (`next build` / `next start`) refuses to run unless the four required variables are set. Dev is exempt.

| Variable | Needed | Purpose |
|---|---|---|
| `API_UPSTREAM_ORIGIN` | required | Backend origin for the proxy and server reads |
| `CATALOG_API_BASE_URL` | required | Backend origin for catalogue, photos and reviews (normally the same) |
| `SITE_URL` | required (`https://`) | Public origin: canonical URLs, Open Graph, sitemap, robots |
| `NEXT_PUBLIC_RAZORPAY_MODE` | required | `test` or `live`: which Razorpay key prefix the browser accepts. Inlined at build time, so rebuild after changing it |
| `NEXT_PUBLIC_IMAGE_ORIGIN` | optional | CDN origin (for example Cloudflare R2) when the API returns absolute photo URLs |
| `NEXT_PUBLIC_SENTRY_DSN` | optional | Turns on Sentry error tracking |
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | optional | Turns on Plausible analytics (page views, add to cart, checkout started, purchase) |
| `CATALOG_MODE`, `CATALOG_DIST_DIR` | optional | `api` builds into `.next-api`; `CATALOG_DIST_DIR` overrides the output folder |
| `MANLY_DEBUG`, `NEXT_PUBLIC_MANLY_DEBUG`, `MANLY_LOG_FORMAT` | no | Request tracing; leave off in production |

Only `NEXT_PUBLIC_` variables reach the browser. Never put secrets in them. `.env.example` lists every variable with no values.

## Deploy (Render)

`render.yaml` is a Blueprint for a Node web service (Node 22, `npm ci && npm run build`, `npm start`, health check `/api/health`). Every variable is `sync: false`: Render asks for the values in its dashboard.

1. Deploy the backend first and note its public origin. Its `STOREFRONT_ORIGINS` must contain this site's `https://` origin.
2. Create the service from the Blueprint and set the four required variables (`NEXT_PUBLIC_RAZORPAY_MODE=live` only with live keys on the backend), plus any optional ones.
3. The app sets security headers itself; the Content Security Policy is report-only until checkout runs clean under it.
4. Smoke test: home, a product, add to cart, sign in, a Razorpay payment, `/sitemap.xml`, `/robots.txt`, `/admin`.

Any other Node 20+ host works the same way: `npm ci`, `npm run build`, `npm start`.

## End-to-end tests

`npm run e2e` runs `e2e/` with Playwright against a running storefront (`E2E_BASE_URL`, default `http://127.0.0.1:3015`) and API (`:8004`), using the installed Google Chrome at 375 px and 1280 px. Public tests (policies, 404, health, browse and add to cart) need nothing else. The checkout and owner tests need test accounts on the API you run against: set `E2E_CUSTOMER_LOGIN`, `E2E_CUSTOMER_PASSWORD`, `E2E_OWNER_LOGIN`, `E2E_OWNER_PASSWORD`; without them they skip. Never use production accounts.

## Owner screens

Sign in with the owner account and open `/admin`: products and photos, orders, enquiries, production, invoices, after-sales, refunds, reviews, coupons, reports (date range, CSV) and site content (hero, announcement bar, about, contact, social links).
