# Launch progress (feat/launch-ready)

Resume here after a reset: read this file, then `docs/decisions.md`, then `git log --oneline master..`.

## Done
- Homepage "Build your café racer" (2026-12-08): hero with bike picker + Shop parts (→ /catalog?model=), static assembled line-art bike; anatomy section with real API products per mounting point (lib/anatomy.ts, lib/home-builder.ts), sticky diagram + hotspots on desktop, snap carousel with mini diagrams on mobile; loading / outage+retry / no-fitment / unavailable states; reduced motion. Old pinned scroll hero removed.
- Design system foundation: src/styles tokens/base/components/layout/features, Card/Badge/Icon primitives (commit acaa34b)
- 1. Scroll-driven line-art café racer hero (verified 375/1440 at 0/50/92/100%, reduced motion, no horizontal scroll)

## In progress
- PAUSED: owner dashboard redesign. `src/lib/owner-insights-compute.ts` written (pure aggregation, uncommitted). Next: `src/lib/owner-insights.ts` server fetch (paid orders pages, enquiries, custom orders, quoted enquiry details for validUntil, catalog model facets → slug map), Recharts components, /admin/orders URL filters for Needs-attention links.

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
