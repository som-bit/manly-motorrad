// Owner-editable storefront content that is not a product: home hero, home sections and footer.
// This is the single source the owner dashboard will edit once the backend serves it
// (GET /api/site-content; see docs/launch-progress.md). Until then, edit it here.
//
// Rules (CLAUDE.md "Content"): images are only ever owner uploads. Leave an image `null` and the
// page shows a same-size "Image here" placeholder; leave a caption `null` and it shows a text
// placeholder. Never point an image at public/ (only public/brand/ is used, for the logo).

export type SiteImage = { src: string; alt: string } | null;

export type PartTileContent = {
  label: string;
  note: string;
  /** Catalog category names this tile links to (case-insensitive regex source); null links elsewhere. */
  categoryMatch: string | null;
  /** Used when categoryMatch is null or no category matches. */
  href: string;
  image: SiteImage;
};

export type SiteContent = {
  hero: { kicker: string; headline: { lead: string; accent: string; rest: string }; intro: string };
  material: { title: string; line: string; image: SiteImage };
  parts: { title: string; tiles: PartTileContent[] };
  fitment: { title: string };
  madeToOrder: { title: string; image: SiteImage; steps: { title: string; body: string }[]; cta: { label: string; href: string } };
  builds: { title: string; items: { image: SiteImage; bike: string | null; part: string | null }[] };
  footer: { tagline: string; location: string; gstin: string | null };
};

export const siteContent: SiteContent = {
  hero: {
    kicker: "Carbon fibre parts · Made in India",
    headline: { lead: "Carbon,", accent: "cut", rest: "for the classics." },
    intro: "Made in Kolkata for the Interceptor 650, Continental GT 650 and CB350. Each part is cut for one bike, not most bikes.",
  },
  material: { title: "The material", line: "Twill laid by hand, one sheet at a time.", image: null },
  parts: {
    title: "Shop by part",
    tiles: [
      { label: "Front fenders", note: "Cut to your fork.", categoryMatch: "front|fender|mud ?guard", href: "/catalog", image: null },
      { label: "Rear huggers", note: "Tucked tight over the tyre.", categoryMatch: "hugger", href: "/catalog", image: null },
      { label: "Side panels", note: "Twill or forged, gloss or matte.", categoryMatch: "side ?panel", href: "/catalog", image: null },
      { label: "Custom", note: "Your part, drawn from scratch.", categoryMatch: null, href: "/enquiries/new", image: null },
    ],
  },
  fitment: { title: "Fits your bike" },
  madeToOrder: {
    title: "Made to order",
    image: null,
    steps: [
      { title: "Enquire", body: "Tell us the bike, the year and the part you have in mind. Photos help." },
      { title: "Quote", body: "A written quote: spec, finish, price, lead time and payment terms." },
      { title: "Build", body: "Laid up and finished by hand on our bench, to the quote you accepted." },
    ],
    cta: { label: "Start a custom enquiry", href: "/enquiries/new" },
  },
  builds: {
    title: "Recent builds",
    items: [
      { image: null, bike: null, part: null },
      { image: null, bike: null, part: null },
      { image: null, bike: null, part: null },
    ],
  },
  footer: { tagline: "Carbon fibre parts for classic motorcycles.", location: "Kolkata, India", gstin: null },
};
