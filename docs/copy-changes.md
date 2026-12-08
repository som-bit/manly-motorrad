# Copy changes: workshop voice

Branch `feat/launch-ready`, 2026-12-08. This rewrites the storefront copy to sound like a small carbon fibre workshop: short, specific, a little dry. British-motorcycle heritage, made in India.

**Rules followed:**
- **Removed:** the banned words (only "Explore" was present) and every exclamation mark (none were present).
- **No invented facts:** nothing invented about weights, ply counts, customer numbers, reviews or stats. Unknowns are bracketed placeholders, listed below for the owner.
- **Buttons say what happens.**
- **Small labels** (`Fits:`, `Made to order · 21–28 days`) are set in mono uppercase by CSS. The source text stays in sentence case so screen readers read it normally.

## For the owner: placeholders to fill in

These render on the live site exactly as written, brackets included, until replaced. Search the repo for the bracketed text.

| Placeholder | Where it shows | File | What to put there |
|---|---|---|---|
| `[WORKSHOP CITY]` | Home hero, under the headline: "Made in [WORKSHOP CITY] for the Interceptor 650…" | `src/app/page.tsx:36` | The city the parts are made in, e.g. "Pune". |
| `[WORKSHOP CITY]` | Footer on every page: "Made in [WORKSHOP CITY], India." | `src/components/site-chrome.tsx:20` | Same city. |
| `[QUOTE TURNAROUND DAYS]` | Custom-part request page intro: "…usually within [QUOTE TURNAROUND DAYS] working days." | `src/app/enquiries/new/page.tsx:8` | A number or range you can keep to, e.g. "2" or "2–3". Delete the clause if there's no reliable figure. |
| `[CLEAR COAT]` | Enquiry form, "Gloss twill" finish: "2×2 twill under a gloss [CLEAR COAT] clear." | `src/components/enquiry-form.tsx:20` | The clear coat used, e.g. "UV-stable 2K". Delete the bracket if you'd rather not say. |

**Facts not added because the data doesn't exist yet:** products have no weight, weave, finish or ply fields, so no per-part spec labels were added. Doing so would show the same placeholder on every product page. To show labels like `2×2 twill · gloss UV clear` and `Weight: 420 g` per part, the backend needs these optional product fields:
- `weightGrams`
- `weave`: 2×2 twill, plain, forged…
- `finish`: gloss or matte, plus the clear coat
- `ply`

The storefront parser can then render them with the existing `.label` style.

**Checked and kept as fact:**
- "Made in India": owner brief.
- The finish options (twill or forged, gloss or matte): already offered on the enquiry form.
- "Interceptor 650, Continental GT 650 and CB350": the previous hero copy named these bikes.
- Lead times: always from the API's real `leadTime`.

## Strings changed, by page

### Site-wide
| Where | Before | After |
|---|---|---|
| Meta description (`layout.tsx`) | Explore Manly Motorrad motorcycle parts, listed motorcycle models and creator-credited product photography. Confirm fitment before ordering. | Carbon fibre parts for the Royal Enfield Interceptor 650, Continental GT 650 and other classics. Made in India. Check fitment before you order. |
| Footer tagline (`site-chrome.tsx`) | Carbon fibre parts for classic motorcycles. | Carbon fibre parts for classic motorcycles. Made in [WORKSHOP CITY], India. |
| Fitment notice under part lists (`site-chrome.tsx`) | Confirm model year and variant fitment with Manly Motorrad before ordering. Parts marked Sample are illustrative and have unverified fitment. | Tell us your bike's year and variant before you order. We'd rather check than guess. Parts marked Sample are for illustration; their fitment isn't checked. |
| Header nav when the account service is down (`auth-session.tsx`) | Account unavailable | Account |
| Account-service error, title (`auth-session.tsx`) | We couldn't check your session. | We can't reach your account right now. |
| Account-service error, body | The account service is unavailable. Please try again. | The fault is on our side. Browsing parts still works; try again in a minute. |
| Account-service error, buttons | Retry session check · Continue browsing parts | Try again · See all parts |
| 404 page (`not-found.tsx`) | 404 / PART NOT FOUND · This part took a different turn. · We couldn't find that page. Explore the catalog to find your next detail. · Back to catalog | 404 · No part at this address. · The link may be old, or the part has been retired. · See all parts |
| Page error (`error.tsx`) | This page couldn't load · Try loading it again, or return to the parts catalog. · Browse parts | Something broke on our side. · Try the page again. If it keeps failing, the parts list still works. · See all parts |

### Home
| Where | Before | After |
|---|---|---|
| Hero kicker | Carbon fibre · Classic motorcycles | Carbon fibre parts · Made in India |
| Hero description | Parts matched to your bike, for Interceptor, Continental GT and CB350 owners. | Made in [WORKSHOP CITY] for the Interceptor 650, Continental GT 650 and CB350. Each part is cut for one bike, not most bikes. |
| Hero buttons | Browse parts · Check fitment (both went to the catalog) | See all parts · Check fitment (now jumps to the fitment picker on the same page) |
| Section kicker and heading | Collection · Browse parts | Custom finishes · Twill or forged · Gloss or matte · Off the bench |
| Section link | View catalog → | See all parts → |
| Fitment form button | Find parts | Check fitment |
| Fallback link when there are no filters | Browse the catalog | See all parts |
| Empty state | No parts listed yet · Check back for new listings. | Nothing listed yet. · The workshop is between batches. Check back soon, or ask us to make the part you need. |

The headline "Carbon, *cut* for the classics." and the assembly game copy ("Built. Now fit yours", "Scroll to assemble") already fit the voice and are unchanged.

### Catalog
| Where | Before | After |
|---|---|---|
| Heading area (page and loading skeleton) | Collection · Parts catalog · Browse by motorcycle model and part category. | The catalog · Parts catalog · Everything we make, sorted by bike. Pick yours to see what fits. |
| Filter button | Apply filters | Show parts |
| Stale filter link | This filter link is no longer valid · Clear the filters to choose from the current motorcycle models and categories. | That filter link has gone stale. · The bikes or categories in it have changed. Clear it and pick again. |
| Nothing listed | No parts listed yet · Check back for new listings. | Nothing listed yet. · The workshop is between batches. Check back soon, or ask us to make the part you need. |
| Page past the end | No parts on this page · Return to the first page of these results. | Nothing on this page. · The list is shorter than the link expects. Start from page one. |
| No matches | No matching parts · Try another motorcycle or category, or clear the filters. [Clear filters] | Nothing for that combination yet. · Try another bike or category, or ask us to make it. [Request a custom part] [Clear filters] |
| Catalog or part can't load (`catalog-unavailable.tsx`) | The parts catalog is temporarily unavailable / Part details are temporarily unavailable · Try loading this page again in a moment. | We can't load the catalog right now. / We can't load this part right now. · The fault is on our side. Try again in a minute. |
| Card link | View part → | See the part → |
| Card fitment (now a mono label) | Royal Enfield Interceptor 650 / … · unverified | Fits: Royal Enfield Interceptor 650 / … · not checked |
| Card lead time (now a mono label) | Manufacturing lead time: 21–28 days | Made to order · 21–28 days |
| Card without a photo | Workshop showcase · Sample · no photo · Photo unavailable | Workshop build · photo to follow · Sample listing · Photo to follow |
| Availability fallback (`lib/catalog.ts`) | Confirm availability with Manly Motorrad | Ask us about availability |

### Product page
| Where | Before | After |
|---|---|---|
| Breadcrumb | ← Back to catalog | ← All parts |
| Fitment heading | Confirmed fitment · Sample motorcycle fitment · unverified · Motorcycle fitment | Fits · Sample fitment · not checked · Fitment |
| Missing fitment details | Confirm model year · Confirm variant | Year to confirm · Variant to confirm |
| No fitment | No motorcycle fitment has been listed for this part. | No fitment listed yet. Ask us before you order. |
| Fitment note | Confirm your motorcycle's model year and variant with Manly Motorrad before ordering. Some fitment details are missing. | Tell us your bike's year and variant before you order. Some details are still to confirm. |
| Lead time (now a mono label) | Manufacturing lead time: 21–28 days | Made to order · 21–28 days |
| Sample listing | Illustrative listing · unavailable to order. | Sample listing. Not for sale. |
| Notes heading | Installation notes | Fitting notes |
| Workshop one-off | This part is featured by Manly Motorrad. Contact the workshop to confirm motorcycle fitment, price and availability. · View the @manlymotorrad Instagram highlight ↗ | A one-off from the workshop, not a stock part. Ask us about fitment, price and lead time for yours. · See the build on @manlymotorrad ↗ |
| Not orderable (`product-actions.tsx`) | This part is unavailable to add to cart. | Not available to order online. Ask us about it. |
| Added to cart | Added to your cart. | In the cart. |

### Cart, wishlist, checkout
| Where | Before | After |
|---|---|---|
| Cart back link and eyebrow | ← Continue browsing · Your selection | ← All parts · On the bench |
| Empty cart | Your cart is empty · Choose an available part from the catalog to add to your cart. · Browse parts | Nothing on the bench yet. · Pick a part that fits your bike and it lands here. · See all parts |
| Checkout button | Review checkout | Go to checkout |
| Guest note | Your cart is kept when you sign in or create an account. | Your cart stays put when you sign in or create an account. |
| Wishlist back link and eyebrow | ← Continue browsing · Saved for later | ← All parts · Set aside |
| Empty wishlist | Your wishlist is empty · Save a part to find it quickly next time. · Browse parts | No parts set aside. · Save a part and it waits here until you're ready. · See all parts |
| Checkout eyebrow | Secure checkout | Delivery and payment |

### Orders and custom work
| Where | Before | After |
|---|---|---|
| No orders | No orders yet · Your orders will appear here once you start payment. · Browse parts | No orders yet. · Once you pay for a part, it shows up here with its progress. · See all parts |
| Order not found | Order not found · This order isn't available in your account. | We can't find that order. · It isn't linked to the account you're signed in with. |
| Enquiries intro | Custom carbon parts made for your motorcycle. Send photos and details, review the quote, and track the build. | Parts we don't list, made for your bike. Send photos, get a quote, follow the build. |
| No enquiries | No enquiries yet · Tell us your bike and the part you have in mind. The workshop replies with a quote, lead time and price. · Start an enquiry | No custom work on the books. · Tell us the bike and the part you have in mind. We reply with a written quote: spec, price and lead time. · Request a custom part |
| Enquiries list button | New enquiry | Request a custom part |
| Request page intro | Tell us about your motorcycle and the part you want. The workshop replies with a written quote: specification, price, lead time and payment terms. | Tell us the bike and the part. We reply with a written quote: spec, price, lead time and payment terms, usually within [QUOTE TURNAROUND DAYS] working days. |
| Model field example | e.g. BMW S 1000 RR | e.g. Continental GT 650 |
| Finish: gloss twill | Classic 2×2 twill weave under a deep clear coat. | 2×2 twill under a gloss [CLEAR COAT] clear. |
| Finish: matte twill | Twill weave with a satin, low-glare finish. | 2×2 twill under a satin clear. Less glare. |
| Finish: forged gloss / matte | Marbled forged carbon under a gloss coat. / Marbled forged carbon with a satin finish. | Forged carbon, marbled, under a gloss clear. / Forged carbon, marbled, under a satin clear. |
| Finish: other | Describe a colour tint, weave or finish we should match. | A tint, weave or finish you want matched. Describe it below. |

**To confirm:** the matte twill is now described as 2×2 like the gloss one. Its old copy just said "twill weave". Correct it if the matte uses a different weave.

### Account and sign-in
| Where | Before | After |
|---|---|---|
| Default eyebrow (`auth-shell.tsx`) | YOUR NEXT RIDE STARTS HERE | Customer account |
| Guest link | ← Explore parts as a guest | ← Carry on without an account |
| My account back link | ← Browse parts | ← All parts |
| Sign in | Back for the details. · Sign in to manage your profile. The parts catalogue is always open to guests. | Sign in. · For your cart, orders and custom work. You don't need an account to look at parts. |
| Create account | Make it yours. · Create a customer account and keep your profile ready for your next visit. | Create an account. · You need one to order a part or request a custom one. It takes a minute. |
| Forgot password | Find your way back. · Enter your account email to request password reset instructions. | Reset your password. · Enter your account email and we'll send reset instructions. |
| Reset password | A fresh start. · Choose a new password. After resetting, sign in again on each device. | Choose a new password. · After the reset, sign in again on each device. |

## Deliberately not changed
- **`src/lib/customer-api.ts`** (cart line notices such as `cartBlockMessage`): the file has uncommitted work in progress, so it was left alone. Its strings are already plain; review them when that work lands.
- **Checkout, payment, quote and validation messages** (`checkout/page.tsx` messages, `order-payment.tsx`, `razorpay-payment.tsx`, `quote-accept.tsx`, `storefront-validation.ts`): they describe exactly what happened to an order or payment. Their wording stays as it is.
- **Owner and workshop screens:** "WORKSHOP ACCESS", "Behind the details.", "Add the next detail." These are not customer-facing, but they are the same template tone. Rewrite them in a later pass.
- **Sample products in `src/data/products.ts`** (BMW S 1000 RR, Ducati Panigale V4): data, not copy. Flagged in `docs/design-audit.md`.
- **"See the weave"** is not used yet: no page has a close-up weave photo for it to open. Add it when product galleries get a detail shot.
- **Already in voice and left alone:** wishlist, review and Instagram states.
