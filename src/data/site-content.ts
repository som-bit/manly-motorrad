// Owner-editable storefront content that is not a product: home hero, home sections and footer.
// This is the single source the owner dashboard will edit once the backend serves it
// (GET /api/site-content; see docs/launch-progress.md). Until then, edit it here.
//
// Leave an image `null` to show a same-size "Image here" placeholder.

import madeToOrderPhoto from "./images/manly-made-to-order.jpg";
import materialPhoto from "./images/manly-material-twill.jpg";
import type { ProductPhoto } from "@/lib/catalog";

export type SiteImage = { src: string; alt: string; optimize?: boolean } | null;
type CreditedSiteImage = NonNullable<SiteImage> & Pick<ProductPhoto, "credit">;

export type SiteContent = {
  hero: { kicker: string; headline: { lead: string; accent: string; rest: string }; intro: string };
  material: { title: string; line: string; image: CreditedSiteImage | null };
  parts: { title: string };
  fitment: { title: string };
  madeToOrder: { title: string; image: CreditedSiteImage | null; steps: { title: string; body: string }[]; cta: { label: string; href: string } };
  builds: { title: string; items: { image: SiteImage; bike: string | null; part: string | null }[] };
  footer: { tagline: string; location: string; gstin: string | null };
};

export const siteContent: SiteContent = {
  hero: {
    kicker: "Carbon fibre parts · Made in India",
    headline: { lead: "Carbon,", accent: "cut", rest: "for the classics." },
    intro: "Made in India for the Interceptor 650, Continental GT 650 and CB350. Each part is cut for one bike, not most bikes.",
  },
  material: {
    title: "The material",
    line: "Twill laid by hand, one sheet at a time.",
    image: {
      src: materialPhoto.src,
      alt: "Manly Motorrad café-racer side panels showing twill weave and forged carbon fibre",
      credit: { name: "Manly Motorrad", url: "https://www.instagram.com/p/DbYOlySnzWd/" },
    },
  },
  parts: { title: "Shop by part" },
  fitment: { title: "Fits your bike" },
  madeToOrder: {
    title: "Made to order",
    image: {
      src: madeToOrderPhoto.src,
      alt: "A customized Royal Enfield Continental GT 650 with its amber headlight on",
      credit: { name: "Mehraj (@mehraj_on_s1k)", url: "https://www.instagram.com/p/DbXfGurkgdd/?hl=en&img_index=2" },
      optimize: true,
    },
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
