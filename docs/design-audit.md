# Storefront design audit

Read-only audit, 2026-12-08, branch `feat/launch-ready` (b281e91). No code was changed.

**Scope:** home, catalog, product page (`/products/carbon-cafe-racer-side-panels`), cart, checkout and custom-order enquiry (`/enquiries/new`), each checked at 390px and 1440px in Chromium against `npm run dev` on :3015.

**What could not be seen live:**
- The catalog was in **preview mode** (the footer reads "Catalog preview"), so prices, the buy panel, the mobile buy bar, the wishlist and reviews never rendered.
- `/api/users/me` returned **502**, so cart, checkout and the enquiry form only showed the session-error state.

Items for those states come from reading the code and are marked *(code)*. Screenshots are in `.playwright-mcp/audit/`, which git ignores.

---

## Fix first: top 10

1. [ ] **The carbon light washes out text.** The moving WebGL highlight sits behind eyebrows, subtitles and headings on every page. At 390px, the catalog subtitle "Browse by motorcycle model…" and the product eyebrow "TANK & TRIM" are close to unreadable. Only the home page has a fix, a `text-shadow` patch (`src/features/home/rider-home.module.css:251`). Either keep the highlight out of the content column, or put headers on a surface. `src/lib/carbon-surface-gl.ts` (shader), `src/components/carbon-surface.tsx`, `src/styles/base.css:113`.
2. [ ] **The session error has no styling at all.** `.auth-feedback` has no layout rule; the only rule is a width at `src/styles/components.css:122`. The heading, text, button and link stack with zero gap on the raw carbon. At 1440px the button and the link touch. It also bypasses `StatePanel`. This is the screen every signed-out or offline visitor sees on cart, checkout and enquiry. `src/components/auth-session.tsx:139-144`.
3. [ ] **The footer wordmark reads "MANLYMOTORRAD".** `.site-footer a { display: inline-flex }` turns `.footer-brand` into a flex box, and the space before `<strong>` collapses. `src/styles/layout.css:107` overrides `layout.css:37-38`.
4. [ ] **Catalog: 7 of 12 cards are empty boxes.** Each is a 260–320px dark gradient with "WORKSHOP SHOWCASE" or "SAMPLE · NO PHOTO" in small caps, so the grid reads as a wall of identical placeholders. Photo-less items need a compact card or should sort last. `src/features/catalog/product-card.tsx:23-27`, `src/styles/features.css:27-34,37`.
5. [ ] **One hover stacks five effects.** Hovering a product card triggers a border change, a bigger shadow, a 2px lift, a 1.03 image zoom and a pointer spotlight. Pick one (the image zoom or the border). `src/styles/components.css:41-48`, `src/styles/features.css:36,53-62`, `src/components/spotlight.tsx`.
6. [ ] **Sample data contradicts the brand.** The site is for Interceptor, Continental GT and CB350, but the sample products are BMW S 1000 RR and Ducati Panigale V4, and so is the enquiry placeholder. `src/data/products.ts` (since removed: products now come only from the API), `src/features/custom-orders/enquiry-form.tsx:82`.
7. [ ] **Every page opens with the same header.** It's a diamond, then an uppercase eyebrow, then a Playfair H1, then a brass gradient underline. On product pages the eyebrow repeats the breadcrumb ("TANK & TRIM" twice). `src/styles/components.css:258-289`, `src/app/products/[slug]/page.tsx:61,64`, and the eyebrows in `catalog/page.tsx:25`, `cart/page.tsx:10`, `checkout/page.tsx:417`, `customer-enquiries.tsx:17`.
8. [ ] **Uppercase tracked labels are everywhere.** Nav, buttons, field labels, categories, "View part", counters, kickers, results count and pagination are all small caps. There are 11 different letter-spacing values (.08, .12, .14, .16, .2, .24, .28, .3 and .32em, plus `normal` and `0`). Limit caps to two tracking tokens and use sentence case for links and labels. `src/features/home/rider-home.module.css:30,73,131,139,156,213`, `src/styles/components.css:214,291`, `src/styles/layout.css:43`.
9. [ ] **The home page has three CTAs to `/catalog` and two headings that say "Browse parts".** The hero has "Browse parts" and "Check fitment", both going to `/catalog`. The section H2 is also "Browse parts", followed by a "View catalog" link and a "Find parts" button. The nav link "Fitment" points at a visually hidden H2. `src/app/page.tsx:38-39,44-45,48`, `src/components/auth-session.tsx:117`.
10. [ ] **The primary button is a gradient with a glow.** A vertical brass gradient, an 8–40px brass glow shadow and a hover lift on every primary button. A flat brass fill is enough on this background. `src/styles/components.css:100-108,124`. The same pattern repeats in `src/features/owner/workshop-dashboard.module.css:208`.

---

## Site-wide (layout, chrome, tokens)

- [ ] **Fonts:** within limits. Two families, Inter and Playfair Display (`src/app/layout.tsx:34-35`). The Geist face in the DOM comes from the Next dev overlay only.
- [ ] **Radii:** consistent. Computed styles show only `2px` (`--radius`), plus `50%` on the availability dots. Three exceptions:
  - the mobile game bar uses `border-radius: var(--space-4)`, which is 16px and uses a spacing token as a radius (`src/features/home/rider-home.module.css:176`)
  - the scrollbar thumb uses `var(--space-2)` (`src/styles/base.css:29`)
  - `rounded-[var(--radius)]` is redundant with `.carbon-skeleton` (`src/components/ui/skeleton.tsx:10`)
- [ ] **Raw colours outside tokens**, which breaks the `tokens.css` rule:
  - `#030303` and `#050505` in `src/styles/base.css:113,117`
  - `#101412` and `#050706` in `src/styles/features.css:33`
  - `#161616` and `#060606` three times in `features.css:81,166,207`
  - `#080808` in `features.css:85`
  - `#07130E` in `src/features/home/rider-home.module.css:231`
  - 14 `rgb()` literals in `rider-home.module.css`
  - `rgb(201 162 77 / .12)` in `src/styles/layout.css:85`
  - `#DDB963` and `#C9A24D` in `src/features/owner/workshop-sales-chart.tsx:25`
- [ ] **Hard-coded motion outside the duration tokens:**
  - `rider-home.module.css:113-127`: 450ms, 1.4s, 1.3s, 1.6s, 140ms and 2.8s
  - `assembly-game.tsx:62-68`: 250, 650 and 400ms
  - `components.css:317`: skeleton 1.6s
  - `base.css:102-105`: 60–240ms stagger delays
- [ ] **Uniform glass cards.** One recipe for every surface: translucent fill, `backdrop-filter`, a 24–48px drop shadow and a hairline. 14 selectors are aliased onto it (`src/styles/components.css:8-30`). Shadows this heavy on a near-black page add little; consider flat panels.
- [ ] **Decorative gradients with no job:**
  - the `.hairline` fade (`components.css:270`)
  - the heading underline fade (`components.css:284`)
  - the brass glow under every product image (`features.css:33`)
  - the radial vignettes on the photo stage and thumbnails (`features.css:81,166,207`)
- [ ] **Header at 390px.** The wordmark wraps onto two lines ("MANLY / MOTORRAD", 48px tall) because of `.2em` tracking at 20px (`src/styles/layout.css:42-43`).
- [ ] **"Account unavailable" in the primary nav.** When the session check fails, an error message becomes a nav label (`src/components/auth-session.tsx:124`).
- [ ] **Content waits for scroll to appear.** `data-reveal` holds sections and cards at `opacity: 0` until they scroll into view (`src/styles/base.css:98-99`). Full-page captures, link previews and fast scrollers see blank cards; on home at 390px, cards 2 and 3 were blank. Consider a transform-only effect, or reveal only once on first load.
- [ ] **Every alert animates.** `.alert` slides in on every render, including `StatePanel` empty states present at page load (`src/styles/components.css:252-255`).
- [ ] **WebGL loads on every page.** The carbon background is mounted eagerly in the root layout, against the "lazy-load heavy/WebGL visuals" rule (`src/app/layout.tsx:49`).
- [ ] **Leftover spotlight variables.** `Spotlight` writes `--rx` and `--ry` (tilt) on every pointer move, but nothing reads them (`src/components/spotlight.tsx:31-33`).
- [ ] **Filler copy:**
  - "YOUR NEXT RIDE STARTS HERE" (`src/features/account/auth-shell.tsx:4`)
  - the 404 "This part took a different turn… find your next detail" (`src/app/not-found.tsx:4`)
  - "Behind the details." and "Add the next detail." (`src/app/owner/login/page.tsx:6`, `src/app/admin/products/new/page.tsx:13`)
- [ ] **No emoji and no stock icon sets.** Lucide is used once (`RotateCcw`, `assembly-game.tsx:4`). Text arrows (← → ↗ ↓) are used consistently with `aria-hidden`. No fake stats or testimonials exist; reviews come from the API (`product-reviews.tsx:49`).

## Home (`/`)

- [ ] **The hero kicker is unreadable** over the brightest part of the weave at both widths (`src/app/page.tsx:34`, `rider-home.module.css:26-32`).
- [ ] **Centred on mobile, left-aligned on desktop.** The hero is centred below 1024px (`rider-home.module.css:22`). Combined with the centred "Scroll to assemble" cue, it gives the page a stock-landing-page feel; at 390px the bike is only 351×211px under the copy.
- [ ] **The H2 is as big as the H1.** "Browse parts" (H2) uses `--text-display`, the same as the hero H1 (`rider-home.module.css:35,238`). At 390px it breaks onto two lines next to a wrapped "VIEW CATALOG".
- [ ] **The fitment selects have no chevron.** `background: transparent` drops the brass chevron set by `.select` / `[data-slot="native-select"]` (`rider-home.module.css:223` vs `src/styles/components.css:335`). The catalog's selects do show it.
- [ ] **Two labels for one action.** The same filter submits as "Find parts" here and "Apply filters" on the catalog (`page.tsx:60`, `catalog/page.tsx:78`).
- [ ] **The staggered card offsets look accidental.** Cards sit 0, 48 and 96px down (`rider-home.module.css:242-243`), giving a ragged bottom edge. The notice box below is 2/3 width and left-aligned under a 3-column grid.
- [ ] **Card numbers carry no meaning.** "01 / 02 / 03" on cards is a decorative index (`product-card.tsx:31`, `components.css:291`).
- [ ] **Every card says "View part →"** even though the whole card is already the link (`product-card.tsx:36`).
- [ ] **Heavy tracking.** The fitment labels use `.24em` and `gap: 8px`, a raw value instead of a token (`rider-home.module.css:209,213`).

## Catalog (`/catalog`)

- [ ] **The subtitle is unreadable over the carbon light** at 390px (`catalog/page.tsx:27`, `components.css:289`).
- [ ] **One identical card template for all 12 items, 7 of them empty** (see top 10 #4). At 390px the single column makes the page about 6,700px tall.
- [ ] **The page indicator looks like a button.** "PAGE 1 OF 2" has a brass border that reads as clickable (`features.css:17`).
- [ ] **Mixed alignment at the bottom.** Pagination is centred and the notice below it is left-aligned at a narrower width (`features.css:13,15`).
- [ ] **Unnecessary height class.** `h-11` on the selects is overridden by `.select` `min-height: 48px` (`catalog/page.tsx:63,71`).
- [ ] **Off-brand sample cards.** The sample cards show BMW and Ducati fitment (top 10 #6).

## Product page (`/products/[slug]`)

- [ ] **The category appears twice.** It's in the breadcrumb and again as the eyebrow (`page.tsx:61,64`), and the eyebrow is unreadable over the light.
- [ ] **The photo is framed twice.** It sits in a padded black matte inside a hairline box, with brass corner brackets on top (`features.css:81-83`, `components.css:294-305`, `product-gallery.tsx:14`). The brackets are pure decoration.
- [ ] **Preview mode leaves a dead column.** At 1440px nothing sits under the title (`page.tsx:58,75`), and the fitment card below is centred with `margin: … auto` while everything above is left-aligned (`features.css:105`).
- [ ] **Fitment list bullets.** The fitment list uses rotated brass diamonds as bullets (`features.css:103`), the same motif as `.accent-line`. The motif is overused.
- [ ] *(code)* **The price is the only gold here.** In API mode, the price, availability pill, lead time, actions and fitment stack in one glass panel; the price's brass colour is the only accent there, which is good. Check the mobile buy bar once the API catalog is live (`features.css:127-148`).

## Cart (`/cart`)

- [ ] **The live state was only the session error** (top 10 #2). Two "continue browsing" links appear on one short screen (`cart/page.tsx:8`, `auth-session.tsx:143`).
- [ ] *(code)* **No photo credit in the cart.** Cart thumbnails pass `credit: { name: "" }`, which drops the photo credit the project rules require (`src/features/cart/saved-products.tsx:236`).
- [ ] *(code)* **The "Remove" button is restyled as an underlined link** by a descendant selector rather than a variant (`features.css:213-214`).
- [ ] *(code)* **The brass accent is overused for numbers.** Line totals, the subtotal, payment totals and prices are all brass. Brass is also the CTA colour, so totals compete with the checkout button (`features.css:217,233,272`, `components.css:292`).

## Checkout (`/checkout`)

- [ ] **Generic tab title.** The tab title falls back to "Manly Motorrad | Carbon parts catalog" because the page is a client component without metadata (`src/app/checkout/page.tsx:1`).
- [ ] **The "Secure checkout" eyebrow is reassurance copy with no substance** (`checkout/page.tsx:417`).
- [ ] **The page needs a split.** It's 429 lines, over the ~200-line component guideline; a split would also make the layout states easier to audit.
- [ ] *(code)* **Three stacked glass panels** (delivery, summary, payment) with identical treatment, so the payment step has no visual priority (`checkout/page.tsx:47-62`).

## Custom-order enquiry (`/enquiries/new`)

- [ ] **The intro paragraph sits in a full glass card** above the form, which is its own glass card too. That makes two stacked panels for one paragraph and one form (`enquiries/new/page.tsx:8`, `components.css:10`).
- [ ] *(code)* **The form borrows five unrelated class names** (`account-form product-form enquiry-form shopping-summary checkout-panel`), and the finish options reuse `.checkout-address` (`enquiry-form.tsx:68,91,93`). It works, but any change to checkout or account styling will silently restyle this form.
- [ ] *(code)* **Off-brand placeholder:** "e.g. BMW S 1000 RR" (`enquiry-form.tsx:82`).
- [ ] *(code)* **Brass corner brackets** are added to photo previews too (`enquiry-photo-picker.tsx:30`, `enquiry-photos.tsx:9`).

---

## Every animation and effect on the site

| # | Effect | Trigger / where it shows | Source | Reduced motion |
|---|---|---|---|---|
| 1 | WebGL carbon-weave background with a moving light; drifts on its own after 2.6s idle and follows the pointer, touch and scroll | Every page, fixed behind content | `src/components/carbon-surface.tsx`, `src/styles/base.css:113-117`, mounted in `src/app/layout.tsx:49` | Static frame |
| 2 | Click pulse (light boost) on pointerdown | Every page | `carbon-surface.tsx:199-203` | Off |
| 3 | CSS fallback radial glow that follows the pointer (no WebGL) | Every page when WebGL fails | `base.css:117`, `carbon-surface.tsx:144-152` | Static |
| 4 | Route change fade (React `ViewTransition`) | Every navigation | `layout.tsx:54`, `base.css:92-96` | Duration token goes to 0 |
| 5 | Scroll reveal: fade-up, staggered by 60ms per child | Home parts header and cards, catalog grid, product support block | `src/components/reveal.tsx`, `base.css:97-107` | Off |
| 6 | Pointer spotlight (radial highlight that follows the cursor) | Product cards | `src/components/spotlight.tsx`, `features.css:53-62` | Off |
| 7 | Card hover: border, shadow, −2px lift; press scale .99 on touch | Product cards and `.card-interactive` | `components.css:41-51` | Lift off |
| 8 | Image zoom 1.03 on card hover | Product card photo | `features.css:35-36` | Duration 0 |
| 9 | Button hover lift −2px with growing brass glow; press scale .98 and darken | All `.btn`, `.primary-link`, `.brass-action` | `components.css:92-126` | Lift off |
| 10 | Colour and underline transitions on links, nav and caps links | Site-wide | `base.css:43`, `components.css:148,165`, `layout.css:59` | Duration 0 |
| 11 | Field border and focus-glow transitions | All inputs | `base.css:62-71` | Duration 0 |
| 12 | Option-card border transition | Checkout addresses, enquiry finishes | `components.css:194` | Duration 0 |
| 13 | Mobile menu slide and fade | Header below 900px | `layout.css:77-82` | Duration 0 |
| 14 | Mobile buy bar slides up when the main CTA leaves the screen; smooth-scrolls back to it on tap | Product page under 700px (API mode) | `src/features/product/mobile-buy-bar.tsx`, `features.css:127-148` | Instant scroll |
| 15 | Alert slide-in | Every `.alert`, `StatePanel` and confirmation | `components.css:252-255` | Off |
| 16 | Skeleton shimmer (infinite) | Loading rows and skeletons | `components.css:313-320` | Off |
| 17 | Delivery progress step colour transition | Order and checkout progress | `features.css:276` | Duration 0 |
| 18 | Thumbnail border transition | Product gallery | `features.css:85` | Duration 0 |
| 19 | Assembly game: scroll, wheel or drag pulls parts in from exploded positions (per-frame CSS vars `--e/--d/--f`) | Home hero | `src/features/home/assembly-game.tsx`, `rider-home.module.css:98-110` | Bike shown assembled |
| 20 | Part lock: brass stroke flash, dimension callout fade, bike scale bump, damped wheel wobble, counter colour flash, 8ms haptic vibration | Home hero, each fitted part | `assembly-game.tsx:54-70`, `rider-home.module.css:113-116` | Off |
| 21 | Finale brass sweep across the bike | Home hero when complete | `rider-home.module.css:119-120,125` | Off |
| 22 | Idle engine and exhaust jitter (140ms, infinite) and carbon-fill shimmer (2.8s, infinite) | Home hero when complete, paused offscreen | `rider-home.module.css:121-127`, `assembly-game.tsx:128` | Off |
| 23 | 3D camera tilt and parallax of unfitted parts following the pointer | Home hero, fine pointer only | `assembly-tilt.tsx` (since removed) | Off |
| 24 | Carbon highlight on bike parts following the pointer | Home hero | `assembly-light.tsx` (since removed) | Off |
| 25 | Cursor-following hint label ("scroll here to build" / "scroll to shop") | Home hero, fine pointer only | `assembly-cursor-hint.tsx` (since removed), `rider-home.module.css:144-164` | Hidden |
| 26 | Reward link fade-up ("Built. Now fit yours") | Home hero when complete | `rider-home.module.css:134-135` | Off |
| 27 | Smooth scrolling on anchor links | Site-wide | `base.css:5` | `auto` |
| 28 | Owner dashboard: gradient bar chart, glass blur panels, scroll mask | `/admin` (not in audit scope; listed for completeness) | `workshop-dashboard.module.css:94,208,296`, `workshop-sales-chart.tsx:25` | n/a |

**Observations on motion.**
- Reduced-motion coverage is thorough.
- The problem is quantity: items 1, 2, 6, 7, 8 and 9 all fire on a single mouse pass over the catalog.
- On the home page, items 22–25 keep running on top of item 1.
- Items 6 and 23 duplicate pointer tracking; three separate `pointermove` listeners run on the home page (items 1, 6, 24) plus a fourth inside the hero (item 23).
- Item 22 is a perpetual 140ms jitter; motion that never stops is the effect most likely to read as gimmicky and to bother motion-sensitive users who have not set the OS preference.
