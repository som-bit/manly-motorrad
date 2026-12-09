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

### Placeholders to fill (search the repo for the bracketed text)
| Token | Where | What to put |
|---|---|---|
| `[LEGAL BUSINESS NAME]` | `src/data/policies.ts` (terms) | Registered business name |
| `[BUSINESS ADDRESS]` | `src/data/policies.ts` (terms), `src/app/contact/page.tsx` | Registered or workshop address |
| `[GSTIN]` | `src/data/policies.ts` (terms), `src/app/contact/page.tsx` | GST number (also set `footer.gstin` in `src/data/site-content.ts`) |
| `[EFFECTIVE DATE]` | `src/data/policies.ts` (all four policies) | Date the policies take effect |
| `[JURISDICTION CITY]` | `src/data/policies.ts` (terms) | City whose courts apply |
| `[GRIEVANCE OFFICER NAME]` | `src/data/policies.ts` (privacy) | Named grievance officer |
| `[SUPPORT EMAIL]` | `src/data/policies.ts` (privacy, refund), `src/app/contact/page.tsx` | Shown from the owner setting when it exists; otherwise fill in |
| `[SUPPORT PHONE]` | `src/app/contact/page.tsx` | Shown from the owner WhatsApp number setting when it exists |
| `[SUPPORT REPLY TIME]` | `src/app/contact/page.tsx` | For example "one working day" |
| `[RETURN WINDOW DAYS]` | `src/data/policies.ts` (refund, shipping) | Days after delivery to raise a request |
| `[READY-STOCK DISPATCH DAYS]` | `src/data/policies.ts` (shipping) | Dispatch time for in-stock parts |

### What you must do by hand
1. Fill the placeholders above; have the policy wording reviewed (it is drafted, not legal advice).
2. Set `SITE_URL` to the live domain in production; copy `.env.example` to `.env.local` for local work.
3. Sign in as a customer and as the owner and click through the items under "Not verified", at 390px and 1440px. Start with a paid order, a coupon from `/api/owner/coupons`, a custom order from enquiry to dispatch, and a refund.
4. Confirm `NEXT_PUBLIC_RAZORPAY_MODE=live` only when going live with live keys.
5. Add coupons in the backend (there is no coupon screen in the workshop; only the checkout box). The workshop has no after-sales photo or coupon management beyond what is listed above.
6. Open the PR for `feat/go-live` into `master`. I did not push, as asked.

### Known gaps
- `checkout-review.tsx` is about 470 lines (it was 430); splitting its quote and payment state machine is a refactor I did not take on unattended.
- The customer side of after-sales (raising a return from My orders) is not built; the owner screens read requests the API already holds.
- The WhatsApp webhook endpoints in the OpenAPI are backend-only.

