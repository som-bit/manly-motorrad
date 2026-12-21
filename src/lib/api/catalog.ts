import "server-only";
import { cache } from "react";
import { productPhotoUrlPattern, type CatalogProduct, type CatalogQuery, type ProductPhoto, type ProductSpecs } from "@/lib/catalog";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

type Facet = { value: string; name: string; count: number };
export type CatalogListing = {
  products: CatalogProduct[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  total: number;
  filters: { models: Facet[]; categories: Facet[] };
};
type Result<T> = { status: "ok"; data: T } | { status: "unavailable"; requestId?: string };
type ListingResult = Result<CatalogListing> | { status: "invalid-filter" };
type DetailResult = Result<CatalogProduct> | { status: "not-found" };
type JsonObject = Record<string, unknown>;

function object(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid catalogue object");
  return value as JsonObject;
}
function string(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid catalogue text");
  return value;
}
function nullableString(value: unknown): string | null {
  return value == null ? null : string(value);
}
function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("Invalid catalogue collection");
  return value;
}
function number(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error("Invalid catalogue number");
  return value;
}
function integer(value: unknown): number {
  const result = number(value);
  if (!Number.isSafeInteger(result)) throw new Error("Invalid catalogue integer");
  return result;
}
function mediaUrl(value: unknown): string {
  const result = string(value);
  if (productPhotoUrlPattern.test(result)) return result;
  const url = new URL(result);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid media URL");
  return result;
}
function parseProduct(value: unknown, detail = false): CatalogProduct {
  const item = object(value);
  const category = item.category === null ? null : object(item.category);
  if (category) string(category.id);
  const photos: ProductPhoto[] = array(item.media).map((value) => {
    const media = object(value);
    const credit = object(media.credit);
    return { src: mediaUrl(media.url), ...(media.thumbnailUrl == null ? {} : { thumb: mediaUrl(media.thumbnailUrl) }), alt: string(media.alt), credit: { name: string(credit.name), url: credit.url == null ? undefined : mediaUrl(credit.url) } };
  });
  const price = item.price === null ? null : object(item.price);
  const currency = price ? string(price.currency) : null;
  if (currency && !/^[A-Z]{3}$/.test(currency)) throw new Error("Invalid currency");
  const leadTime = item.leadTime === null ? null : object(item.leadTime);
  const product: CatalogProduct = {
    id: string(item.slug), slug: string(item.slug), name: string(item.name), category: category ? string(category.name) : "Uncategorized",
    photos, models: [],
    price: price ? { amount: number(price.amount), currency: currency! } : null,
    availability: nullableString(item.availability),
    featured: item.featured === true,
    leadTime: leadTime ? { minDays: integer(leadTime.minDays), maxDays: integer(leadTime.maxDays), note: nullableString(leadTime.note) } : null,
  };
  if (product.leadTime && product.leadTime.minDays > product.leadTime.maxDays) throw new Error("Invalid lead time");
  if (detail) {
    const fitment = object(item.fitment);
    product.description = nullableString(item.description);
    product.installationNotes = nullableString(item.installationNotes);
    product.fitment = {
      status: string(fitment.status), notes: nullableString(fitment.notes),
      entries: array(fitment.entries).map((value) => {
        const entry = object(value);
        return { model: string(entry.model), modelName: string(entry.modelName), years: entry.years === null ? null : array(entry.years).map(integer), variant: nullableString(entry.variant) };
      }),
    };
    product.models = Array.from(new Set(product.fitment.entries.map((entry) => entry.modelName)));
    product.specs = parseSpecs(item.specs);
  }
  return product;
}
function parseSpecs(value: unknown): ProductSpecs | null {
  if (value == null) return null;
  const specs = object(value);
  const dimensions = specs.dimensions == null ? null : object(specs.dimensions);
  return {
    weave: nullableString(specs.weave),
    finish: nullableString(specs.finish),
    weightGrams: dimensions?.weightGrams == null ? null : number(dimensions.weightGrams),
  };
}
function parseListing(value: unknown): Omit<CatalogListing, "total"> {
  const data = object(value);
  const pagination = object(data.pagination);
  const filters = object(data.filters);
  const facets = (value: unknown, key: string): Facet[] => array(value).map((value) => {
    const facet = object(value);
    return { value: string(facet[key]), name: string(facet.name), count: integer(facet.count) };
  });
  const parsed = {
    products: array(data.products).map((value) => parseProduct(value)),
    pagination: { page: integer(pagination.page), limit: integer(pagination.limit), total: integer(pagination.total), totalPages: integer(pagination.totalPages) },
    filters: { models: facets(filters.models, "key"), categories: facets(filters.categories, "id") },
  };
  if (parsed.pagination.page < 1 || parsed.pagination.limit < 1) throw new Error("Invalid pagination");
  return parsed;
}

// Catalog data is tagged so owner edits can drop it at once (POST /api/owner/revalidate). Development
// always fetches fresh; production otherwise refreshes within a minute.
export const CATALOG_TAG = "catalog";
const catalogCache = { revalidate: process.env.NODE_ENV === "development" ? 0 : 60, tags: [CATALOG_TAG] };
const request = cache(async (path: string, operation: "catalog.list" | "catalog.detail"): Promise<{ status: number; data?: unknown; requestId: string }> => {
  const trace = startRequestTrace(operation);
  try {
    const base = process.env.CATALOG_API_BASE_URL;
    if (!base) throw new Error("Missing catalogue API URL");
    const url = new URL(base.replace(/\/$/, "") + path);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid catalogue API URL");
    const response = await fetch(url, {
      next: catalogCache,
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json", [REQUEST_ID_HEADER]: trace.requestId },
    });
    if (!response.ok) {
      trace.complete(response.status);
      return { status: response.status, requestId: trace.requestId };
    }
    const envelope = object(await response.json());
    if (envelope.success !== true || envelope.statusCode !== 200) throw new Error("Invalid catalogue response");
    trace.complete(response.status);
    return { status: response.status, data: envelope.data, requestId: trace.requestId };
  } catch {
    trace.complete(502, "unavailable");
    return { status: 502, requestId: trace.requestId };
  }
});
function listPath(query: CatalogQuery) {
  const params = new URLSearchParams({ page: String(query.page ?? 1), limit: "12" });
  if (query.model) params.set("model", query.model);
  if (query.category) params.set("category", query.category);
  return `/api/catalog/products?${params}`;
}

export async function getCatalog(query: CatalogQuery = {}): Promise<ListingResult> {
  let requestId: string | undefined;
  try {
    const [response, baseline] = await Promise.all([request(listPath(query), "catalog.list"), request(listPath({}), "catalog.list")]);
    requestId = baseline.requestId;
    if (baseline.status !== 200) throw new Error("Catalogue unavailable");
    const full = parseListing(baseline.data);
    requestId = response.requestId;
    if (response.status === 400 && (query.model || query.category)) return { status: "invalid-filter" };
    if (response.status !== 200) throw new Error("Catalogue unavailable");
    const listing = parseListing(response.data);
    return { status: "ok", data: { ...listing, filters: full.filters, total: full.pagination.total } };
  } catch {
    return { status: "unavailable", requestId };
  }
}

export const getProduct = cache(async (slug: string): Promise<DetailResult> => {
  let requestId: string | undefined;
  try {
    const response = await request(`/api/catalog/products/${encodeURIComponent(slug)}`, "catalog.detail");
    requestId = response.requestId;
    if (response.status === 404 || response.status === 403) return { status: "not-found" };
    if (response.status !== 200) throw new Error("Product unavailable");
    const product = parseProduct(response.data, true);
    if (product.slug !== slug) throw new Error("Unexpected product");
    return { status: "ok", data: product };
  } catch {
    return { status: "unavailable", requestId };
  }
});

/**
 * The newest published products that have a photo, for the home page's "Recent builds". The
 * listing carries no fitment, so each pick is read in full for the bike names (cached like every
 * catalogue read); a pick whose detail fails keeps its listing data.
 */
export async function getRecentProducts(count = 3): Promise<Result<CatalogProduct[]>> {
  let requestId: string | undefined;
  try {
    const newest = await request("/api/catalog/products?sort=newest&limit=12", "catalog.list");
    requestId = newest.requestId;
    if (newest.status !== 200) throw new Error("Catalogue unavailable");
    const picks = parseListing(newest.data).products.filter((product) => product.photos.length > 0).slice(0, count);
    const details = await Promise.all(picks.map((product) => getProduct(product.slug)));
    return { status: "ok", data: picks.map((product, index) => {
      const detail = details[index];
      return detail.status === "ok" ? detail.data : product;
    }) };
  } catch {
    return { status: "unavailable", requestId };
  }
}

/**
 * Up to six published products for the home page: products the owner featured (by their rank)
 * first, then the newest. Updates as soon as the owner publishes, through the catalog tag.
 */
export async function getHomeProducts(): Promise<Result<CatalogProduct[]>> {
  let requestId: string | undefined;
  try {
    const [featured, newest] = await Promise.all([
      request("/api/catalog/products?featured=true&sort=featured&limit=6", "catalog.list"),
      request("/api/catalog/products?sort=newest&limit=6", "catalog.list"),
    ]);
    requestId = newest.requestId;
    if (newest.status !== 200) throw new Error("Catalogue unavailable");
    const picked = featured.status === 200 ? parseListing(featured.data).products : [];
    const seen = new Set(picked.map((product) => product.slug));
    for (const product of parseListing(newest.data).products) if (!seen.has(product.slug)) picked.push(product);
    return { status: "ok", data: picked.slice(0, 6) };
  } catch {
    return { status: "unavailable", requestId };
  }
}
