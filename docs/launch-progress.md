# Launch progress (feat/launch-ready)

Resume here after a reset: read this file, then `docs/decisions.md`, then `git log --oneline master..`.

## Done
- Hero assembly game (2026-12-08): scroll/drag over the bike fits 7 parts, counter + carbon staircase progress, finale sweep + idle shimmer, reward link, reset, cursor hints; browse zone scrolls normally.
- 1. Scroll-driven line-art café racer hero (verified 375/1440 at 0/50/92/100%, reduced motion, no horizontal scroll)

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
