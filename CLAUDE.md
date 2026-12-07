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
- **`src/app/api/**/route.ts`**: thin same-origin proxy with allowlists (`lib/api-proxy.ts`). No business logic; the backend owns rules, prices and stock.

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
