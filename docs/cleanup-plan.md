# Frontend cleanup and architecture plan

Branch `chore/cleanup`, 2026-12-08. Plan only: nothing below has been executed. Commits are never pushed.

**Ground rules (from you):**
- No functionality change.
- Pages look the same unless a bug is fixed.
- The assembly-game hero stays.

Anything that would change behaviour is marked **ASK** and waits for a yes.

## Phase 0: hero (done, `2ec0d45`)

- **Decision: the liquid carbon hero.** The hero part of `e9988b8` is reverted. The assembly game is removed; `carbon-reveal*.tsx` and `carbon-reveal-gl.ts` are back.
- The two Instagram photos are replaced by "Image here" placeholders. Home images are owner uploads only.
- Kept from `e9988b8`:
  - "Made in India" copy
  - clip-reveal tuning
  - `owner-insights-compute.ts` (planned dashboard work)

## Phase 1: audit findings

### Security

| # | Rank | Finding | Proposed action |
|---|------|---------|-----------------|
| S1 | **High** | **No security headers.** `next.config.js` sets no CSP, `X-Frame-Options` / `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`. The checkout and owner pages can be framed, so clickjacking is possible. | Add `headers()` in `next.config.js`: `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a minimal `Permissions-Policy`. CSP goes in **report-only** first (allow `checkout.razorpay.com`, `api.razorpay.com`, `*.razorpay.com` frames). Report-only means behaviour does not change; it is enforced after a clean report. |
| S2 | Med | **Inconsistent CSRF guard.** `api/owner`, `api/owner/instagram/preview` and `api/enquiries` reject non-GET requests without a same `Origin` + `X-Requested-With: manly-storefront`. `api/users/[...path]` (login, checkout payment, addresses, orders) and `api/cart` don't check at the proxy. Protection there depends on the backend and on the cookie's SameSite flag. | **ASK:** add the same Origin check to non-GET requests in both proxies (defence in depth, one helper in `lib/api-proxy.ts`). Every client call already goes through `requestApi`, which sends both headers, so real users see no change. |
| S3 | Med | **Razorpay key accepts test keys only.** `orders-api.ts:45` and `custom-order-api.ts:80` reject any `keyId` that is not `rzp_test_…`. Live payments will fail at launch. This is a launch blocker, not a vulnerability. | **ASK:** allow `rzp_live_` too. That changes behaviour, so it's not in this pass unless you say so. |
| S4 | Med | **Session cookie flags are set by the backend.** The proxy passes `Set-Cookie` through unchanged (`api-proxy.ts:19`), so `httpOnly`, `Secure` and `SameSite` are the backend's job. Not verifiable from this repo. | Check in the backend repo (`manly_motorrad_backend`). Nothing to change here. |
| S5 | Low | Product page `/products/<unknown>` returns HTTP **200** with "Part not found". `loading.tsx` streams before `notFound()` runs, so it's a soft 404 and bad for SEO. | Leave (the fix moves the loading boundary, which changes how the page looks). Noted. |
| S6 | Low | `/claude-security` scan **could not run**: no Workflow tool in this session. `npm audit`: **0 vulnerabilities**. | Run the scan in a session with workflows enabled. |
| S7 | Info | Node.js 22.13.0 on this machine has high-severity CVEs (a hook flagged CVE-2026-111497, RCE in the Brotli decoder). | Upgrade Node to ≥ 22.23.4. Machine-level, not a repo change. |

**Checked and fine:**
- No `dangerouslySetInnerHTML`, `innerHTML` or `eval`.
- The only `NEXT_PUBLIC_` variable is `NEXT_PUBLIC_MANLY_DEBUG`; upstream origins are server-only.
- Owner pages check session and `role === "owner"` on the server (`readServerSession` in each admin page / `WorkshopOrdersShell`), and the backend enforces it again.
- `signInDestination` blocks open redirects (`//`, backslash, control characters).
- Uploads are capped while streaming (4 MiB) and MIME-allowlisted on the client and in the proxy.
- Image proxies allow only jpeg/png/webp and set `nosniff`.
- Proxies use strict path allowlists and `redirect: "manual"`.

### Runtime

Checked: 19 routes at 1440px and 390px with the dev server and backend running.

| # | Rank | Finding | Proposed action |
|---|------|---------|-----------------|
| R1 | **Med** | **Hydration mismatch on product pages** (seen at 390px on `/products/2test`). `<Reveal />` in the layout sets `data-revealed` on `[data-reveal]` elements before React hydrates them. | Make `Reveal` wait until after hydration (run in a `useEffect` scheduled after mount, or mark the elements as owned by it). Pure bug fix, same look. |
| R2 | Low | `/catalog`: the first product image is the LCP but lazy-loaded (Next warning). | Add `priority` to the first card's `next/image`. Same look; it only loads sooner. |
| R3 | Low | Missing `global-error.tsx` (for layout errors) and `loading.tsx` on the routes that wait on the server: `/admin*`, `/orders/[orderId]`, `/enquiries*`. `error.tsx` and `not-found.tsx` exist at the root. | Add `global-error.tsx` using the existing `StatePanel`. **ASK** before adding new `loading.tsx` files: they show a skeleton where there's currently a blank wait. |
| R4 | — | WebGL and listener cleanup: `carbon-surface.tsx` removes every listener, cancels its animation frames, disconnects its observer and calls `loseContext()`. `assembly-game.tsx` clears its timer. No leaks found. | None. |
| R5 | — | No horizontal overflow at 390px on any page checked. No `pageerror`s. | None. |

### Dead code and repo hygiene

Sources: knip, plus a manual check of each hit. Ranked by how safe it is to remove.

| # | Rank | Item | Action |
|---|------|------|--------|
| D1 | **High** | Build folders `.next-api` (499 MB), `.next-fixture` (407 MB), `.next-check` (76 MB), `.next-states` (65 MB) | Delete locally (untracked). Add `.next-states/` and `.next-*/` to `.gitignore`. |
| D2 | **High** | **Tracked junk:** `CLAUDE.md.bak`, `.claude/settings.json.bak`, 19 screenshots in `.playwright-mcp/` (tracked even though `.git/info/exclude` lists the folder) | `git rm --cached` the screenshots and the `.bak` files; add `.playwright-mcp/` and `*.bak` to `.gitignore`. |
| D3 | High | Unused components: `instagram-source.tsx`, `owner-instagram-fields.tsx`, `ui/badge.tsx`, `ui/card.tsx`, `ui/icon.tsx` | Delete, with their now-unused CSS: `.instagram-*` in `features.css`, and the lucide icon block in `components.css` if it's unused. **ASK:** the route `api/owner/instagram/preview` is only called from `owner-instagram-fields.tsx`. Delete it too? |
| D4 | Med | Unused deps: `lucide-react` (only `ui/icon.tsx` used it), `tailwindcss-animate` (`plugins: []`) | Remove from `package.json`. |
| D5 | Med | `public/brand/manly-logo.png` (247 KB, unused; the header uses `manly-logo-mark.png`) and an empty `public/images/` | Delete. |
| D6 | Med | Unused exports (8) and exported types (6) that knip lists | Un-export them (or delete if nothing uses them internally). |
| D7 | Keep | `lib/owner-insights-compute.ts` and `recharts`: unused today, but they're for the HIGH "Owner dashboard redesign" item in `docs/launch-progress.md`. | **Keep.** Add a knip ignore with a comment so it stops being flagged. |
| D8 | Keep | `scripts/*.mjs` (backend check scripts, `checkout-quote.test.mjs`) | Keep; add them to knip's entry list. Add a `knip.json`. |
| D9 | Low | `docs/copy-changes.md`: a one-off copy log from today's branch | **ASK:** keep or delete. |
| D10 | Low | `server-only` is imported but not listed in `package.json` (it resolves through Next) | Add it as an explicit dependency (no runtime change). |

## Phase 2: architecture

### Where the code stands today

- 157 files under `src`.
- `app/` pages are mostly thin. Exception: `app/checkout/page.tsx` is a 429-line client component that holds the quote, address and payment state.
- 69 feature components sit flat in `src/components/`. 31 of them import `lib/*-api` parsers or helpers. No component calls `fetch` directly; they go through `requestApi`, `useCustomerResource` or `fetchBrowserApi`.
- One shared client data hook already exists: `useCustomerResource`. It handles load, retry, abort and writes, and 12 files use it.
- There's no TanStack Query or SWR, no react-hook-form, and `zod` is only a transitive dependency.

### Target

```
src/app/                 routes: thin pages, Server Components, compose features
src/features/<domain>/   components + hooks per domain
  catalog/ product/ cart/ checkout/ account/ custom-orders/ home/
  owner/ (products, orders, enquiries, dashboard)
src/lib/api/<domain>.ts  typed clients + parsers (today's *-api.ts, moved), one error type (AuthError)
src/lib/                 shared helpers: auth, tracing, validation, utils
src/components/ui/       primitives only (button, field, alert, ...)
src/components/          site-wide shell only (site-chrome, carbon-surface, reveal, state panels)
```

### Recommendations, with my reasons

1. **Move files into `features/<domain>/` and `lib/api/<domain>.ts`, one domain per commit, moves and import updates only.** No logic changes. Git sees these as renames, so history survives.
2. **Server state: keep `useCustomerResource`; don't add TanStack Query or SWR in this pass.**
   - It's already the single client data hook.
   - Moving 12 call sites to a new library changes caching, retry and refetch behaviour, and you asked for no functionality change.
   - Server Components already fetch the catalogue with tags and `revalidate: 60`. The owner write actions revalidate the catalogue tag (`aea28c9`).
   - I'll move the hook into `lib/` / `features/shared/` and document it as the pattern.
   - **ASK** if you still want TanStack Query; that would be a separate, behaviour-changing PR.
3. **Forms: no react-hook-form or zod migration in this pass,** for the same reason. The hand-written validators in `storefront-validation.ts` and `owner-product-form.ts` already show server errors per field.
4. **Global state:** session is already one React context (`auth-session.tsx`). The cart has no global store and nothing needs one now. No change.
5. **Component splits:** split every `.tsx` file over 250 lines into smaller files, same behaviour:
   - `app/checkout/page.tsx` (429): move the client flow into `features/checkout/`, so the page becomes a thin shell
   - `order-payment.tsx` (342)
   - `carbon-surface.tsx` (335): move the GL setup into `lib/carbon-surface-gl.ts`
   - `workshop-orders.tsx` (284)
   - `saved-products.tsx` (259)

   `assembly-art.ts` (774) is pure path data and stays as is.
6. **Enforce the layers** with ESLint's built-in `no-restricted-imports`, scoped by file glob. This needs no new dependency:
   - `components/ui/**` can't import `@/lib/api/*` or `@/features/*`
   - `features/**` and `components/**` can't import `server-only` modules
   - `app/**/page.tsx` can't call `fetch` (`no-restricted-globals`)

   Add an `npm run arch` script that runs this rule set, plus `npm run knip`.

## Phase 3: execution order

Each step is one or more small commits on `chore/cleanup`. Before every commit: `npx eslint` on the changed files, `npx tsc --noEmit` and `npm run build`. Browser check at 390 and 1440px after each runtime or UI step. Nothing is pushed.

1. `docs(claude)`: update the motion rule in `CLAUDE.md` (hero = assembly game).
2. `fix(security)`: security headers plus CSP in report-only (S1). S2 only if you approve it.
3. `fix(runtime)`: Reveal hydration (R1), catalogue LCP `priority` (R2), `global-error.tsx` (R3).
4. `chore`: `.gitignore`, untrack junk, delete the stale build folders (D1, D2, D5).
5. `chore`: remove dead components, CSS, deps and exports; add `knip.json` (D3, D4, D6, D7, D8, D10).
6. `refactor(api)`: `lib/*-api.ts` → `lib/api/<domain>.ts` (moves only).
7. `refactor(<domain>)`: one commit per domain moving components into `features/<domain>/`, plus the file splits for that domain. Order: catalog, product, cart, checkout, account, custom-orders, owner, home.
8. `chore(arch)`: ESLint layer rules and `npm run arch`.
9. `docs`: update `CLAUDE.md` (folder map, layers) and add `docs/architecture.md`.
10. Run `/pr-review-toolkit:review-pr` and write the 10-line summary.

## Decisions (2026-12-08)

1. Photos: placeholders; owner uploads only. Done in `2ec0d45`.
2. S2: add the Origin + `X-Requested-With` check to the `users` and `cart` proxies.
3. S3: keep test keys by default. Live keys are allowed only behind an env switch, documented in `.env.example`.
4. D3: delete `api/owner/instagram/preview` along with its UI.
5. R3: add `loading.tsx` skeletons to the admin, order and enquiry routes.
6. D9: delete `docs/copy-changes.md`.
7. No new libraries. Centralise all fetching in `src/lib/api/`. Move `useEffect` data fetching to Server Components where they can do it (owner reads, order and enquiry detail, account reads). Writes and live client state stay on `useCustomerResource`.
