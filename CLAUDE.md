# CLAUDE.md: Manly Motorrad storefront

@AGENTS.md

AGENTS.md (imported above) holds the shared agent rules: execution boundaries, components to reuse, proxy contracts, log safety, and the Next.js 16 warning. This file adds commands, architecture and workflow. Do not repeat AGENTS.md content here.

## Stack
Next.js 16 App Router, React 19, TypeScript (strict), Tailwind 3 + `tailwindcss-animate`, Radix Slot + CVA (`src/components/ui/`). Dev: `http://localhost:3015`; API proxied to the Express backend on `127.0.0.1:8004`. Design system: "Carbon Heritage" (see `~/Projects/manly-prompts/design.md`). PR base: `master`.

## Commands
```bash
npm run dev -- -p 3015      # dev server
npm run lint                # eslint src scripts
npx eslint src/path/file.tsx   # one file: use while iterating
npx tsc --noEmit            # type check
npm run build               # production build: run before saying a feature is done
```
No unit-test runner yet. Verify UI changes in the browser (Playwright MCP) at desktop and 390px mobile widths.

## Architecture (3 layers, one direction)
```
app/ (routes, pages, layouts)  ->  components/ (UI)  ->  lib/ (data + logic)  ->  app/api/ proxy  ->  Express API
```
- **`src/app/**/page.tsx`, `layout.tsx`**: routing and data loading only. Server Components by default; fetch on the server via `lib/` functions; compose components. No business rules, no raw `fetch` calls inline.
- **`src/components/`**: presentation and interaction. Props in, events out. Add `"use client"` only to the smallest component that needs state, effects or browser APIs. No direct `fetch`; call a `lib/` function or hook.
- **`src/lib/`**: the "service" layer. Typed API clients (`*-api.ts`, `catalog.ts`, `auth-*.ts`), strict response parsers, validation (`storefront-validation.ts`), pure helpers. No JSX.
- **`src/app/api/**/route.ts`**: thin same-origin proxy with allowlists (`lib/api/proxy.ts`). No business logic; the backend owns rules, prices and stock.

Rule of thumb: if it decides something (price, stock, permission, status), it belongs in the backend; if it shapes or parses data, `lib/`; if it renders, `components/`.

## Folder map
```
src/app/                 routes: products/[slug], catalog, cart, checkout, orders, account,
                         wishlist, login/signup/reset, owner/login, admin/(products|orders)
src/app/api/             proxies: users/[...path], cart/[[...path]], owner/[...path], catalog, products
src/components/          feature components (kebab-case .tsx)
src/components/ui/       primitives: button, field, alert, native-select, skeleton
src/lib/                 API clients, parsers, auth, tracing, utils (cn)
src/data/                static/fallback data
src/app/globals.css      design tokens, carbon surfaces, typography
```
Imports use the `@/` alias (`@/lib/...`, `@/components/...`). Files kebab-case, components PascalCase.

## Coding rules
- TypeScript strict: no `any`, no non-null `!` to silence errors; type API responses through the parsers in `lib/`.
- One component per file when it is exported; keep components under ~200 lines, split otherwise.
- Styling: Tailwind classes + tokens from `globals.css`; merge with `cn()` from `lib/utils.ts`. No inline hex colours, no new CSS files unless a CSS module already exists for that feature.
- Images: `next/image` with width/height or `fill` + `sizes`; keep photo credits (`photo-credit.tsx`).
- Every async UI has loading, empty, error and retry states (`StatePanel`, `LoadingRows`).
- Accessibility: semantic HTML, labelled inputs, visible focus, `aria-live="polite"` for status, keyboard reachable, colour contrast AA.
- Performance: Server Components first, no large client bundles, lazy-load heavy/WebGL visuals, respect `prefers-reduced-motion`.
- Prices are formatted from integer paise returned by the API (INR); never compute totals client-side for payment.

## Design rules
Every value lives in `src/styles/tokens.css`; stylesheets and `tailwind.config.ts` read its variables. Never write a raw colour, font, size, spacing or radius anywhere else. `src/lib/theme.ts` mirrors two colours for JS-only APIs (theme-color meta, Razorpay); keep it in step.
- **Fonts:** Archivo (`--font-sans`) for headings and body, condensed (`--wdth-condensed`) for display and h1/h2, expanded only for the wordmark. IBM Plex Mono (`--font-mono`) for prices, part numbers, specs and small labels. No other fonts.
- **Type scale:** display 72/56/40, h2 32, h3 22, body 17, small 14, label 12 mono uppercase at 0.12em (`--tracking-label`; the only tracking besides `--tracking-display`). Line height 1.05 display, 1.6 body. Max text width 62ch (`--measure`).
- **Colour:** carbon #0d0d0d, graphite #1a1a1a, bone #f2efe8, racing green #0f3d2e, brass #b08d57. Brass is accent only: buttons, links, one rule line (the page-head rule), plus focus and selected states. Muted text and hairlines are bone mixed down. The one exception is `--signal-red`, for errors and destructive actions only. No purple, no blue.
- **No gradients**, except the carbon weave (`carbon-surface.tsx` and its CSS fallback). The hero bike illustration (`assembly-bike*.tsx`) is artwork and exempt.
- **Spacing:** 4/8/12/16/24/32/48/64/96/128 only (`--space-*`). Section padding `--section-gap`: 96–128px desktop, 64px mobile. Fixed sizes that are not spacing (tap target, control heights, thumbnails, icons) use their named tokens.
- **Radius:** one radius, `--radius` 4px, everywhere; `--radius-none` (0) only for full-bleed images.
- **No emoji in UI.** Text arrows (← → ↗) are fine with `aria-hidden`.
- **Motion:** at most 3 signature animations site-wide: the carbon surface, the hero assembly game (`assembly-game.tsx`, the signature hero animation), scroll reveal. Everything else gets at most a colour or border transition. Current overage is listed in `docs/design-audit.md`; cut it, do not add to it.
- **Content: owner-sourced only.**
  - Product images and details come only from what the owner uploads with each product in the dashboard (API). No local product data; no images from `public/` (no Instagram screenshots, stock or AI images). The only file used from `public/` is the logo in `public/brand/`.
  - Missing data shows a placeholder the same size as the real content, so nothing shifts when the owner fills it in: `ImagePlaceholder` ("Image here", carbon tile, bone text) and `TextPlaceholder` ("Product details", "Specs coming soon").
  - Non-product content (home hero, home section copy, footer details) lives in `src/data/site-content.ts` until the backend site-content endpoint exists (`docs/launch-progress.md`). Contact details come from `GET /api/store-settings`.
  - Home section photos: exactly two static, owner-approved photos, each shown with its `PhotoCredit`: "The material" (`src/data/images/manly-material-twill.jpg`) and "Made to order" (`src/data/images/manly-made-to-order.jpg`). Add no others.
  - "Recent builds" has no static photos: it shows the cover photos of the newest published products (`recentBuilds` in `lib/home-content.ts`), with placeholders until there are three.
  - Every placeholder has a matching owner field: photos (multi-upload, reorder, first is the cover), description, fitment, lead time, weave, finish, weight.
  - Logo: `public/brand/manly-logo-mark.png` at `--logo-h` (40px) in the header and footer, colours unchanged.
- **Left-align by default.** Centre only with a stated reason (a short label under its own chart bar, a lone centred icon).

## Security
- Never read, print or commit `.env*`. Server-only values never use the `NEXT_PUBLIC_` prefix.
- Auth is the httpOnly `manly_session` cookie via the proxy; never store tokens in `localStorage`.
- Add a backend path to a proxy allowlist only when the task asks for it.
- No `dangerouslySetInnerHTML` with API or user content.

## Git
- Feature branch only (`feat/...`, `fix/...`), never directly on `master`. Branch, commit or push only when the user says so.
- Small, focused commits; conventional messages (`feat(checkout): show advance payment stage`).
- Never commit `.env*`, `.next*` build folders, or `tsconfig.tsbuildinfo`. Read `git status` and the diff before committing.

## How to work
1. Big change (new page/flow, more than ~3 files, new API contract): plan mode first; list pages, components and `lib/` functions you will touch; wait for approval.
2. Before writing a new component, search `src/components/` for one to reuse or extend.
3. Check the backend contract (`http://127.0.0.1:8004/api/docs` or backend `docs/openapi.json`) before writing a client or parser.
4. Small diffs, in scope. No drive-by restyling or reformatting.
5. Finish with: file-level `eslint` clean, `npx tsc --noEmit` clean, `npm run build` passes, browser check at desktop + mobile, short summary of what changed and what is not done.
