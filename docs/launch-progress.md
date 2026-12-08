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
