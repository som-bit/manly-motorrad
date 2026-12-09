# Storefront architecture

How the Next.js storefront is put together, and the rules that keep it that way. CLAUDE.md has the short version; `eslint.config.mjs` enforces the import directions.

## Layers

```
src/app/                 routes, layouts, loading and error boundaries, /api proxies
   │
   ▼
src/features/<domain>/   UI for one domain
   │
   ▼
src/components/          shared pieces used by several domains
   │
   ▼
src/components/ui/       primitives

src/lib/                 used by every layer above; imports none of them
src/lib/api/             the only place that talks to the API
```

Imports only go down the stack. ESLint (`no-restricted-imports`) fails the lint if:

| File in | Imports from | Rule |
|---|---|---|
| `src/lib/**` | `@/app`, `@/features`, `@/components` | lib is data and logic only |
| `src/components/**` (not `ui/`) | `@/app`, `@/features` | shared code knows no domain |
| `src/components/ui/**` | `@/app`, `@/features`, any `@/components` outside `ui/` | primitives stay primitive |
| `src/features/**` | `@/app` | features know no routes |
| `src/components/**`, `src/features/**` | the global `fetch` | all requests go through `lib/api/` |

A feature may import another feature's exported component when two domains show the same thing. For example, the owner order screens use `features/checkout/order-summary.tsx`. If a third domain needs it, move it to `components/`.

## Domains (`src/features/`)

| Domain | What it holds |
|---|---|
| `home` | hero assembly game and bike art, home sections (material, made to order, recent builds, fitment, parts), the home CSS module |
| `catalog` | catalog filters, product card, the "catalog unavailable" panel |
| `product` | gallery, photo, specs, reviews, add to cart / wishlist actions, mobile buy bar |
| `cart` | cart and wishlist lists (`saved-products`), cart line, saved product row, wishlist control |
| `checkout` | the checkout flow (`checkout-review`), order payment and its Razorpay bridge, order summary |
| `account` | profile, account forms, saved addresses, auth shell, the customer's orders list |
| `custom-orders` | enquiry form and photos, enquiry list and detail, quotes, custom order detail, progress and payment |
| `owner` | workshop dashboard, sales chart, stock, order list and detail, product list, editor and create wizard |

## Data and state

**Reads.** Public data (catalog, product, store settings) is read in Server Components through `src/lib/api/catalog.ts` and `store-settings.ts`. Signed-in data is read on the server too, where the page can do it:

- `lib/api/server-resource.ts`: `readServerResource(operation, path, parse)` sends the visitor's `manly_session` cookie upstream. It uses the same path, envelope check and parser as the browser, and it never throws. It returns `ready`, `guest`, `denied`, `not-found` or `unavailable`.
- `lib/api/customer-server.ts`: the customer's orders, enquiries and custom orders.
- `lib/api/owner-products-server.ts` and `owner-dashboard.ts`: the owner's products and dashboard.

The page passes customer reads into the client component as `initial`. `useCustomerResource(operation, path, parse, initial)` shows that data straight away instead of a loading state, then still reads once in the browser to refresh it, because on Back the seed can come from a cached page. That read never replaces the result of a write made in the meantime. From then on the hook owns retry, refresh, writes and 401 handling. With no seed (a guest, an owner, or a failed server read), it loads in the browser as before.

Only `/orders`, `/enquiries`, `/enquiries/[id]` and `/custom-orders/[id]` are seeded this way. Everything else signed-in reads in the browser: checkout, cart, wishlist, addresses, product actions and reviews, quote acceptance. Two of those stay browser-only on purpose:
- order detail (`OrderPayment`) is a live payment state machine that polls
- the workshop order list has client-side filters and cursor paging

**Writes.** Writes go from the browser through `requestApi` (`lib/api/client.ts`) to the same-origin proxy in `src/app/api/`. The proxy forwards only allowlisted paths. It also rejects non-GET requests without a matching `Origin` and `X-Requested-With: manly-storefront` (`isAllowedWrite` in `lib/api/proxy.ts`, used by the `users` and `cart` proxies; the `owner` and `enquiries` routes check `Origin` inline). The check compares `Origin` with `request.nextUrl.origin`, so a reverse proxy in front of the app must forward the public host and protocol (`X-Forwarded-Host`, `X-Forwarded-Proto`). Test a login on staging before each release. The backend decides prices, stock, permissions and status; the storefront formats integer paise and never totals a payment.

**Client state.** There is no global store:
- session: `useSession` (`components/auth-session.tsx`)
- each signed-in resource: `useCustomerResource`
- everything else: local component state

**Forms.** Forms are plain controlled components. Server validation errors come back as `AuthError.fields` and show inline through `fieldError` and `ApiFeedback`.

**Loading and errors.** Route-level `loading.tsx` files show skeletons while a server read runs. Async UI uses `StatePanel` and `LoadingRows` for its loading, empty, error and retry states. `global-error.tsx` catches a failure in the root layout.

## Security

- Headers in `next.config.js`: `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a permissions policy. There is also a Content Security Policy, report-only for now, that allows Razorpay Checkout.
- Proxy write guard (above) on `users` and `cart`.
- Razorpay key check: `lib/razorpay-mode.ts` accepts only `rzp_test_` keys, unless `NEXT_PUBLIC_RAZORPAY_MODE=live` was set at build time.
- No tokens in browser storage. Auth is the httpOnly `manly_session` cookie.

## Checks

| Command | What it checks |
|---|---|
| `npm run lint` | ESLint including the layer rules |
| `npm run arch` | lint, then `tsc` with no unused locals or parameters |
| `npm run knip` | unused files, exports and dependencies (`knip.json`) |
| `node --test scripts/checkout-quote.test.mjs` | the checkout quote contract (it parses `features/checkout/checkout-review.tsx`) |
| `npm run build` | production build |

## File size

Split a file past about 250 lines along a seam that already exists: a sub-component, a presentational part, or a non-React renderer (as `lib/carbon-surface-gl.ts` was split from `carbon-surface.tsx`). Four files are still over 250 lines. The two checkout files each hold one large stateful component that should be split once it has tests; the other two are data and parsers:
- `features/checkout/checkout-review.tsx`
- `features/checkout/order-payment.tsx`
- `lib/assembly-art.ts`, which is path data only
- `lib/api/customer.ts` (251 lines), on the line
