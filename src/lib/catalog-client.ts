import { cache } from "react";
import { catalogProducts, filterProducts, type CatalogProduct, type CatalogQuery, type ProductPhoto } from "@/lib/catalog";

type Facet = { value: string; name: string; count: number };
export type CatalogListing = {
  products: CatalogProduct[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  total: number;
  filters: { models: Facet[]; categories: Facet[] };
  mode: "preview" | "api";
};
type Result<T> = { status: "ok"; data: T } | { status: "unavailable" };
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
  if (/^\/api\/catalog\/products\/[a-z0-9]+(?:-[a-z0-9]+)*\/image$/.test(result)) return result;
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
    return { src: mediaUrl(media.url), alt: string(media.alt), credit: { name: string(credit.name), url: credit.url == null ? undefined : mediaUrl(credit.url) } };
  });
  const price = item.price === null ? null : object(item.price);
  const currency = price ? string(price.currency) : null;
  if (currency && !/^[A-Z]{3}$/.test(currency)) throw new Error("Invalid currency");
  const leadTime = item.leadTime === null ? null : object(item.leadTime);
  const product: CatalogProduct = {
    id: string(item.slug), slug: string(item.slug), name: string(item.name), category: category ? string(category.name) : "Uncategorized",
    illustration: "panel", photos, models: [], isSample: false, mode: "api",
    price: price ? { amount: number(price.amount), currency: currency! } : null,
    availability: nullableString(item.availability),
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
  }
  return product;
}
function parseListing(value: unknown): Omit<CatalogListing, "total" | "mode"> {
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

function mode() {
  const value = process.env.CATALOG_MODE ?? "preview";
  if (value !== "preview" && value !== "api") throw new Error("Invalid catalogue mode");
  return value;
}
const request = cache(async (path: string): Promise<{ status: number; data?: unknown }> => {
  const base = process.env.CATALOG_API_BASE_URL;
  if (!base) throw new Error("Missing catalogue API URL");
  const url = new URL(base.replace(/\/$/, "") + path);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid catalogue API URL");
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
  if (!response.ok) return { status: response.status };
  const envelope = object(await response.json());
  if (envelope.success !== true || envelope.statusCode !== 200) throw new Error("Invalid catalogue response");
  return { status: response.status, data: envelope.data };
});
function listPath(query: CatalogQuery) {
  const params = new URLSearchParams({ page: String(query.page ?? 1), limit: "12" });
  if (query.model) params.set("model", query.model);
  if (query.category) params.set("category", query.category);
  return `/api/catalog/products?${params}`;
}

export async function getCatalog(query: CatalogQuery = {}): Promise<ListingResult> {
  try {
    if (mode() === "preview") {
      const filtered = filterProducts(query);
      const page = query.page ?? 1;
      const facet = (values: string[], match: (product: CatalogProduct, value: string) => boolean) => values.map((value) => ({ value, name: value, count: catalogProducts.filter((product) => match(product, value)).length }));
      return { status: "ok", data: {
        mode: "preview", products: filtered.slice((page - 1) * 12, page * 12), total: catalogProducts.length,
        pagination: { page, limit: 12, total: filtered.length, totalPages: Math.ceil(filtered.length / 12) },
        filters: {
          models: facet(Array.from(new Set(catalogProducts.flatMap((p) => p.models))), (p, v) => p.models.includes(v)),
          categories: facet(Array.from(new Set(catalogProducts.map((p) => p.category))), (p, v) => p.category === v),
        },
      } };
    }
    const [response, baseline] = await Promise.all([request(listPath(query)), request(listPath({}))]);
    if (baseline.status !== 200) throw new Error("Catalogue unavailable");
    const full = parseListing(baseline.data);
    if (response.status === 400 && (query.model || query.category)) return { status: "invalid-filter" };
    if (response.status !== 200) throw new Error("Catalogue unavailable");
    const listing = parseListing(response.data);
    return { status: "ok", data: { ...listing, filters: full.filters, total: full.pagination.total, mode: "api" } };
  } catch {
    return { status: "unavailable" };
  }
}

export const getProduct = cache(async (slug: string): Promise<DetailResult> => {
  try {
    if (mode() === "preview") {
      const product = catalogProducts.find((product) => product.slug === slug);
      return product ? { status: "ok", data: product } : { status: "not-found" };
    }
    const response = await request(`/api/catalog/products/${encodeURIComponent(slug)}`);
    if (response.status === 404 || response.status === 403) return { status: "not-found" };
    if (response.status !== 200) throw new Error("Product unavailable");
    const product = parseProduct(response.data, true);
    if (product.slug !== slug) throw new Error("Unexpected product");
    return { status: "ok", data: product };
  } catch {
    return { status: "unavailable" };
  }
});
