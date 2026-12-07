/**
 * "Build your café racer" anatomy: where each kind of part mounts on the line-art bike
 * (geometry in assembly-art.ts) and how real catalogue products are matched to those points.
 * Pure data and selection only; no I/O.
 */
export type HotspotId = "front-end" | "front-fender" | "tank" | "engine" | "exhaust" | "seat" | "tail-panel" | "rear-hugger";

export type Hotspot = {
  id: HotspotId;
  /** Shown on the diagram marker and the product card, so the mapping never relies on colour. */
  label: string;
  /** Marker position in the 1200x720 drawing. */
  marker: readonly [number, number];
  /** Short glide into the mount when the part becomes active, in drawing units. */
  offset: readonly [number, number];
  /** Matched against a product's category and name. */
  match: RegExp;
};

// Front to back, the order a rider walks the bike.
export const HOTSPOTS: readonly Hotspot[] = [
  { id: "front-end", label: "Headlight cowl", marker: [888, 262], offset: [18, -12], match: /head ?light|fly ?screen|visor|nose cowl|front cowl|fairing|meter cover|instrument/ },
  { id: "front-fender", label: "Front fender", marker: [940, 336], offset: [14, -18], match: /front (mud ?guard|fender)|mud ?guard extension|^(mud ?guard|fender)\b/ },
  { id: "tank", label: "Fuel tank", marker: [672, 206], offset: [0, -20], match: /tank/ },
  { id: "engine", label: "Engine guard", marker: [600, 492], offset: [0, 18], match: /engine|sump|crank ?case|clutch cover|cam cover/ },
  { id: "exhaust", label: "Exhaust shield", marker: [300, 556], offset: [-18, 10], match: /exhaust|heat ?shield|silencer|muffler|header/ },
  { id: "seat", label: "Seat", marker: [420, 254], offset: [-10, -16], match: /\bseat\b(?!.*cowl)|saddle/ },
  { id: "tail-panel", label: "Tail cowl", marker: [292, 306], offset: [-18, -8], match: /tail|seat cowl|rear cowl|hump/ },
  { id: "rear-hugger", label: "Rear hugger", marker: [404, 360], offset: [-12, -18], match: /hugger|rear (mud ?guard|fender)|back tyre/ },
];

export const CHASSIS_PARTS = ["frame", "rear-wheel", "front-wheel"] as const;

export function hotspotFor(text: { category: string; name: string }): HotspotId | null {
  const haystack = `${text.category} ${text.name}`.toLowerCase();
  // First match in front-to-back order; categories are checked before names by ordering the haystack.
  return HOTSPOTS.find((spot) => spot.match.test(haystack))?.id ?? null;
}

export type FitmentEntry = { model: string; modelName: string; years: number[] | null; variant: string | null };

/** A purchasable-or-not catalogue product placed on one mounting point. Serializable. */
export type AnatomyProduct = {
  slug: string;
  name: string;
  hotspot: HotspotId;
  price: string;
  /** Display label, e.g. "In stock". */
  availability: string;
  canAddToCart: boolean;
  leadTime: string | null;
  photo: { src: string; alt: string; credit: { name: string; url?: string } } | null;
  fitment: { status: string; entries: FitmentEntry[] };
};

export type BikeOption = { value: string; name: string };

export type BuilderCatalog =
  | { status: "ok"; bikes: BikeOption[]; products: AnatomyProduct[] }
  | { status: "unavailable"; requestId?: string };

/** Listed fitment for this exact catalogue model key. Unknown fitment never counts. */
export function fitsBike(product: AnatomyProduct, bike: string) {
  return product.fitment.status === "known" && product.fitment.entries.some((entry) => entry.model === bike);
}

/** True when listed fitment for the bike still needs the rider to confirm year or variant. */
export function needsConfirmation(product: AnatomyProduct, bike?: string | null) {
  const entries = product.fitment.entries.filter((entry) => !bike || entry.model === bike);
  return product.fitment.status !== "known" || !entries.length || entries.some((entry) => !entry.years?.length || !entry.variant);
}

/**
 * One product per mounting point, front to back, at most six. With a bike selected only
 * products listed as fitting it qualify. Purchasable products win a mounting point.
 */
export function featureProducts(products: readonly AnatomyProduct[], bike: string | null, limit = 6) {
  const featured: AnatomyProduct[] = [];
  for (const spot of HOTSPOTS) {
    const candidates = products
      .filter((product) => product.hotspot === spot.id && (!bike || fitsBike(product, bike)))
      .sort((a, b) => Number(b.canAddToCart) - Number(a.canAddToCart) || a.name.localeCompare(b.name));
    if (candidates[0]) featured.push(candidates[0]);
    if (featured.length === limit) break;
  }
  return featured;
}

export const hotspotById = HOTSPOTS.reduce((byId, spot) => ({ ...byId, [spot.id]: spot }), {} as Record<HotspotId, Hotspot>);
export const isHotspotId = (id: string): id is HotspotId => id in hotspotById;
