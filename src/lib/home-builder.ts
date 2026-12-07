import "server-only";
import { productAvailability, productPrice, type CatalogProduct } from "@/lib/catalog";
import { getCatalog, getProduct } from "@/lib/catalog-client";
import { HOTSPOTS, hotspotFor, type AnatomyProduct, type BuilderCatalog, type HotspotId } from "@/lib/anatomy";

const MAX_PAGES = 5;
const CANDIDATES_PER_SPOT = 4;

function leadTime(product: CatalogProduct) {
  if (!product.leadTime) return null;
  const { minDays, maxDays } = product.leadTime;
  return minDays === maxDays ? `${minDays} days` : `${minDays}–${maxDays} days`;
}

function toAnatomyProduct(product: CatalogProduct, hotspot: HotspotId): AnatomyProduct {
  const photo = product.photos[0];
  return {
    slug: product.slug,
    name: product.name,
    hotspot,
    price: productPrice(product),
    availability: productAvailability(product),
    // Same eligibility as the product page (src/app/products/[slug]/page.tsx).
    canAddToCart: product.mode === "api" && product.availability === "in_stock" && product.price?.currency === "INR",
    leadTime: leadTime(product),
    photo: photo ? { src: photo.src, alt: photo.alt, credit: { name: photo.credit.name, ...(photo.credit.url ? { url: photo.credit.url } : {}) } } : null,
    fitment: { status: product.fitment?.status ?? "unknown", entries: product.fitment?.entries ?? [] },
  };
}

/**
 * Catalogue data for the home anatomy section: bike options (the catalogue's own model facets,
 * so filter values match /catalog) and real products placed on mounting points, with fitment
 * from each product's detail record. Sample and reference listings are never featured.
 */
export async function loadBuilderCatalog(): Promise<BuilderCatalog> {
  const first = await getCatalog({ page: 1 });
  if (first.status !== "ok") return { status: "unavailable", requestId: first.status === "unavailable" ? first.requestId : undefined };
  const pages = [first.data];
  for (let page = 2; page <= Math.min(first.data.pagination.totalPages, MAX_PAGES); page += 1) {
    const next = await getCatalog({ page });
    if (next.status === "ok") pages.push(next.data);
  }
  const listed = pages.flatMap((page) => page.products).filter((product) => product.mode === "api" && !product.isSample && !product.reference);

  const perSpot = new Map<HotspotId, CatalogProduct[]>();
  for (const product of listed) {
    const spot = hotspotFor(product);
    if (!spot) continue;
    const bucket = perSpot.get(spot) ?? [];
    if (bucket.length < CANDIDATES_PER_SPOT) bucket.push(product);
    perSpot.set(spot, bucket);
  }
  const candidates = HOTSPOTS.flatMap((spot) => (perSpot.get(spot.id) ?? []).map((product) => ({ product, spot: spot.id })));
  const details = await Promise.all(candidates.map(async ({ product, spot }) => {
    const detail = await getProduct(product.slug);
    // A failed detail read keeps the product but with unknown fitment, so it is never shown as fitting a bike.
    return toAnatomyProduct(detail.status === "ok" ? detail.data : product, spot);
  }));

  const bikes = first.data.filters.models.filter((model) => model.count > 0).map(({ value, name }) => ({ value, name }));
  return { status: "ok", bikes, products: details };
}
