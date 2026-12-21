// Shapes home-page content for rendering. Copy and static images live in src/data/site-content.ts.
import type { CatalogProduct } from "@/lib/catalog";

type Facet = { value: string; name: string; count: number };
export const supportedModels = (models: Facet[]) => models
  .filter(({ count }) => count > 0)
  .map(({ value, name, count }) => ({ name, count, href: `/catalog?model=${encodeURIComponent(value)}` }));

/** One "Recent builds" tile: an owner-uploaded product photo, or a same-size placeholder. */
export type RecentBuild = { key: string; image: { src: string; alt: string } | null; bike: string | null; part: string | null };

const buildSlots = 3;

/**
 * Recent builds: the cover photo of each of the newest products (lib/api/catalog.ts
 * getRecentProducts), captioned with the part and the first bike it fits. Empty slots stay as
 * placeholders, so the row keeps its size until the owner has published three with photos.
 */
export function recentBuilds(products: CatalogProduct[]): RecentBuild[] {
  const builds: RecentBuild[] = products
    .filter((product) => product.photos.length > 0)
    .slice(0, buildSlots)
    .map((product) => ({
      key: product.slug,
      image: { src: product.photos[0].thumb ?? product.photos[0].src, alt: product.photos[0].alt },
      bike: product.models[0] ?? null,
      part: product.name,
    }));
  while (builds.length < buildSlots) builds.push({ key: `empty-${builds.length}`, image: null, bike: null, part: null });
  return builds;
}
