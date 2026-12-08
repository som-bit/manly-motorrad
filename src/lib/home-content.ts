import { catalogProducts, type ProductPhoto } from "@/lib/catalog";

// Home page content below the hero. A tile or build with a `photo` uses a credited workshop or
// customer photo; one with only a `shot` renders a labelled grey placeholder until that photo is taken.
// Never fill these with stock or AI images.

type Facet = { value: string; name: string; count: number };
export type HomeMediaSource = { photo: ProductPhoto; shot?: never } | { photo?: never; shot: string };
export type PartTile = { label: string; note: string; href: string } & HomeMediaSource;
export type Build = { bike: string; part: string } & HomeMediaSource;

function productPhoto(id: string): ProductPhoto | undefined {
  return catalogProducts.find((product) => product.id === id)?.photos[0];
}

function media(id: string, shot: string): HomeMediaSource {
  const photo = productPhoto(id);
  return photo ? { photo } : { shot };
}

// Links a tile to its catalog category when the catalog has a matching one with stock.
function categoryHref(categories: Facet[], pattern: RegExp): string {
  const match = categories.find(({ name, count }) => count > 0 && pattern.test(name));
  return match ? `/catalog?category=${encodeURIComponent(match.value)}` : "/catalog";
}

export function partTiles(categories: Facet[]): PartTile[] {
  return [
    { label: "Front fenders", note: "Cut to your fork.", href: categoryHref(categories, /front|fender|mud ?guard/i), shot: "SHOT 02: front fender" },
    { label: "Rear huggers", note: "Tucked tight over the tyre.", href: categoryHref(categories, /hugger|rear/i), shot: "SHOT 03: rear hugger" },
    { label: "Side panels", note: "Twill or forged, gloss or matte.", href: categoryHref(categories, /side ?panel/i), ...media("re-cafe-side-panels", "SHOT: side panels") },
    { label: "Custom", note: "Your part, drawn from scratch.", href: "/enquiries/new", ...media("re-custom-upper-tree", "SHOT: custom part") },
  ];
}

export const supportedModels = (models: Facet[]) => models
  .filter(({ count }) => count > 0)
  .map(({ value, name, count }) => ({ name, count, href: `/catalog?model=${encodeURIComponent(value)}` }));

export const buildSteps = [
  { title: "Enquire", body: "Tell us the bike, the year and the part you have in mind. Photos help." },
  { title: "Quote", body: "A written quote: spec, finish, price, lead time and payment terms." },
  { title: "Build", body: "Laid up and finished by hand on our bench, to the quote you accepted." },
];

export const recentBuilds: Build[] = [
  { bike: "Interceptor 650", part: "Vented side panels", ...media("re-interceptor-vented-side-panels", "SHOT: install, vented side panels") },
  { bike: "[BIKE]", part: "[PART]", shot: "SHOT 05: install" },
  { bike: "[BIKE]", part: "[PART]", shot: "SHOT 06: install" },
];
