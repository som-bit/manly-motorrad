# Launch progress (feat/launch-ready)

Resume here after a reset: read this file, then `docs/decisions.md`, then `git log --oneline master..`.

## Done
- Hero assembly game (2026-12-08): scroll/drag over the bike fits 7 parts, counter + carbon staircase progress, finale sweep + idle shimmer, reward link, reset, cursor hints; browse zone scrolls normally.
- 1. Scroll-driven line-art café racer hero (verified 375/1440 at 0/50/92/100%, reduced motion, no horizontal scroll)

- Owner-sourced content (2026-12-08): local/preview catalog removed (API only); "Image here" / "Product details" / "Specs coming soon" placeholders at real size; owner product editor at /admin/products (multi-photo upload, reorder, cover, fitment, lead time, weave, finish, weight, price, stock, publish); logo in header and footer; workshop city Kolkata.

## Backend needed
- **Site content (no CMS endpoint yet).** Home hero, "The material", "Shop by part" tile photos, "Made to order" photo, "Recent builds" and footer GSTIN live in `src/data/site-content.ts` until the backend serves them. Needed:
  - `GET /api/site-content` (public): the `SiteContent` shape in `src/data/site-content.ts`; images as `{ url, alt }` or null.
  - `PATCH /api/owner/site-content` (owner, guarded by `expectedUpdatedAt`): partial update of the same shape.
  - `POST /api/owner/site-content/images` (owner, multipart `photo` + `alt`, 4 MiB) returning an image id/URL, plus a public `GET /api/site-content/images/{imageId}`.
  - Then: a server reader in `src/lib/` replacing the import of `siteContent`, and an owner "Home page" editor in the dashboard.
- **Owner photo preview for unpublished products.** `GET /api/catalog/products/{slug}/images/{imageId}` serves published products only, so the editor can show a draft's photos only in the session that uploaded them. Needed: an owner-only `GET /api/owner/products/{productId}/images/{imageId}`.
- **Footer GSTIN.** Public `GET /api/store-settings` has no GSTIN (only owner `invoice.gstin`). Add a public `gstin` field so the footer reads it from the dashboard instead of `site-content.ts`.

## In progress
- Design system foundation (tokens + primitives)

## Next
- HIGH: Design system: src/styles/tokens, primitives (Card variants, Button, Input, Badge, lucide icons 2 sizes), type scale 12/14/16/20/28/48+, spacing 4..96, motion 150/250/500ms, tabular nums; audit every page
- HIGH: Owner dashboard redesign: 4 KPI cards w/ delta + sparkline, Needs attention strip, Recharts (sales 7D/30D/90D + ghost, top 5 parts, sales by model, status funnel, custom pipeline), insights, table fallbacks; mobile 2x2
- Screenshot audit 375/1440: home, catalog, product, cart, checkout, account, dashboard
- 5. Production readiness: metadata/OG, sitemap, robots, product JSON-LD, security headers + CSP, 404/500, skeletons
- 3. Owner workshop: enquiry inbox, quote builder, production board (backend endpoints exist)
- 2. Apple-store UX: product shelf, fitment picker (personalised catalog), mini-cart drawer, quick add, Buy Now, trust badges
- 4. Store settings page (backend `/api/store-settings` exists)
- 4. Wait for backend: coupons, invoices, returns/warranty, reports, CMS banners/FAQ/policies (not in openapi.json as of 2026-12-07)
- Final: /code-review, /security-review, fix, polish

## Backend endpoints seen (openapi.json, 2026-12-07)
cart, catalog, reviews, owner custom-orders/enquiries/quotes/orders/products/dashboard, store-settings, users/* (custom-orders, enquiries, quotes accept/decline, payments).

## Go-live run (feat/go-live, 2026-12-09)

### Done
1. WhatsApp opt-in on sign-up, account profile, checkout and the enquiry form.
2. Policy pages `/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`, `/contact`, linked in the footer.
3. SEO: metadata and Open Graph on every route, `sitemap.xml` (home, catalogue, policies, every published product), `robots.txt`, Product JSON-LD, favicon.
4. `.env.example` with every variable the app reads.
5. Coupon box and Buy Now.
6. Owner workshop under `/admin`: enquiry inbox and detail with private notes and close; quote builder (send, revise, status); production board and custom-order detail (allowed steps only, advance and balance gates, carrier and tracking on dispatch, notes, cancel); invoices list with invoice PDF and packing slip; customer invoice download on paid orders and settled custom orders; after-sales requests (approve, reject, receive, complete) and refunds; review moderation.
7. Fulfillment parameter bug: already `fulfillmentStatus` on `master`; nothing to fix.

### Checks run
`npm run lint`, `npx tsc --noEmit`, `npm run arch` and `CATALOG_MODE=api npm run build` pass after each step. Browser checks at 390px and 1440px covered the sign-up form, the policy pages, the footer links and the product page Buy Now link (no horizontal overflow). Verified over HTTP: `robots.txt`, `sitemap.xml`, product Open Graph tags and JSON-LD, noindex on `/account`, owner and users proxy allowlists (401 for allowed paths, 404 for others).

### Not verified (needs a signed-in session)
No customer or owner credentials were available, and I created no accounts. These compile and type-check but were not clicked through: WhatsApp box on profile, checkout and enquiry; coupon apply and rejection; Buy Now through payment; every `/admin` workshop screen at both widths; invoice download. Do this by hand before launch (see below).

### Placeholders
All policy placeholders are filled (2026-12-21).
Filled from `src/data/business.ts`: support email, phone/WhatsApp, address. GSTIN shows "GST registration in progress" until a number is issued.

### What you must do by hand
1. Have the policy wording reviewed (it is drafted, not legal advice).
2. Set `SITE_URL` to the live domain in production; copy `.env.example` to `.env.local` for local work.
3. Sign in as a customer and as the owner and click through the items under "Not verified", at 390px and 1440px. Start with a paid order, a coupon from `/api/owner/coupons`, a custom order from enquiry to dispatch, and a refund.
4. Confirm `NEXT_PUBLIC_RAZORPAY_MODE=live` only when going live with live keys.
5. Add coupons in the backend (the workshop has no coupon screen; customers only get the checkout box).
6. Open the PR for `feat/go-live` into `master`. I did not push, as asked.

### Known gaps
- `checkout-review.tsx` is about 470 lines (it was 430); splitting its quote and payment state machine is a refactor I did not take on unattended.
- The customer side of after-sales (raising a return from My orders) is not built; the owner screens read requests the API already holds.
- The WhatsApp webhook endpoints in the OpenAPI are backend-only.


## chore/launch-ready (2026-12-22): GO-LIVE CHECKLIST

### Done in code
- [x] Repo hygiene: ignored `next-env.d.ts`, `.playwright-mcp/`, local Claude settings; clean `.claude/settings.json`.
- [x] Dead code and unused CSS removed; layering already enforced by ESLint.
- [x] WhatsApp opt-in removed everywhere (plain `wa.me` link kept).
- [x] Policies: no returns, refund only for undelivered parcels, effective 21 December 2026, Basirhat jurisdiction, grievance officer Gourab Dutta, dispatch in 5 working days; footer links Terms, Privacy, Refunds, Shipping. "Parcel not received? Contact us" on shipped orders.
- [x] Images: backend URLs as given, 600 px thumbnails in grids, lazy loading, skeleton, "Image here" fallback on error or after 15 s, optional CDN origin.
- [x] Production env validation; `render.yaml`; `/api/health`; `.env.example`; README env table and deploy steps.
- [x] Live payments: no test copy anywhere; `NEXT_PUBLIC_RAZORPAY_MODE=live` accepts live keys only; decline, cancel (new message) and retry handled.
- [x] Error pages with support contact; optional Sentry; proxy 5xx logged with the request id.
- [x] Optional Plausible analytics with three events.
- [x] SEO: titles, descriptions, canonical, Open Graph, sitemap of published products, robots, Product JSON-LD, 404.
- [x] Playwright suite (`npm run e2e`): public tests pass at 375 and 1280.
- [x] Public QA sweep at 375, 768 and 1280 over 22 routes: no horizontal scroll, no broken images, one h1 per page, no page errors.

### Needs Somnath
- [ ] Add the four required variables to `.env.local` (none exist there today, so a local production build fails until you do).
- [x] Signed-in QA done on 22 Dec 2026 (customer signup, cart, coupon, address, Razorpay test payment, order and invoice; owner login, every `/admin` screen, CSV export; access rules at 375 and 1280 px). Still not tested: saving site content, issuing a refund, and the "Parcel not received" link on a shipped order. Report: `manly-prompts/site-test-report.md`.
- [ ] Create the Sentry project and Plausible site, then set their variables.
- [ ] Backend: R2 and CDN URLs are not in the backend branch yet; set `NEXT_PUBLIC_IMAGE_ORIGIN` when they are.
- [ ] Live Razorpay keys on the backend, then `NEXT_PUBLIC_RAZORPAY_MODE=live` and a rebuild.
- [ ] Set `SITE_URL` to the live domain; add the domain to the backend's `STOREFRONT_ORIGINS`.
- [ ] Have the policy wording reviewed.
- [ ] Flip the CSP from report-only to enforced after a clean checkout.
