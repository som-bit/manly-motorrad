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
CATALOG_MODE=api npm run build   # production build
node --test scripts/checkout-quote.test.mjs
```

## Environment

| Variable | Needed | Purpose |
|---|---|---|
| `API_UPSTREAM_ORIGIN` | yes | Backend origin for the proxy and server reads |
| `CATALOG_API_BASE_URL` | yes | Backend origin for catalogue, photos and reviews (normally the same) |
| `SITE_URL` | production | Public origin, used for canonical URLs, sitemap and robots |
| `NEXT_PUBLIC_RAZORPAY_MODE` | yes | `test` or `live`: which Razorpay key prefix the browser accepts |
| `CATALOG_MODE` | build | `api` builds into `.next-api` (the production path) |
| `MANLY_DEBUG`, `NEXT_PUBLIC_MANLY_DEBUG`, `MANLY_LOG_FORMAT` | no | Request tracing; leave off in production |

Only `NEXT_PUBLIC_` variables reach the browser. Never put secrets in them.

## Deploy

1. Deploy the backend first and note its public origin. Its allowed storefront origin must be the storefront's domain.
2. On your host (any Node 20+ host: a VPS with a process manager, Render, Railway, Vercel), set `API_UPSTREAM_ORIGIN`, `CATALOG_API_BASE_URL`, `SITE_URL` (the live `https://` domain) and `NEXT_PUBLIC_RAZORPAY_MODE=live`.
3. Build with `CATALOG_MODE=api npm run build`, then start with `CATALOG_MODE=api npm start`. The output is in `.next-api`, so a host that expects `.next` needs `CATALOG_DIST_DIR=.next` at build and start instead.
4. Put the site behind HTTPS. The app sets security headers itself; the Content Security Policy is report-only until checkout runs clean under it.
5. Smoke test: home, a product page, add to cart, sign in, a Razorpay test payment (before switching to live keys on the backend), `/sitemap.xml`, `/robots.txt`, `/admin`.

## Owner screens

Sign in with the owner account and open `/admin`: products and photos, orders, enquiries, production, invoices, after-sales, refunds, reviews, coupons, reports (date range, CSV) and site content (hero, announcement bar, about, contact, social links).
