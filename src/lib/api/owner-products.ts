import { AuthError, requestApi } from "@/lib/api/client";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import { isOrderId } from "@/lib/storefront-validation";

// Owner product editing: strict parsers for /api/owner/products and the photo upload client.
// Contract: backend docs/openapi.json (OwnerProduct, OwnerProductPatch, product images).

export const availabilityOptions = ["in_stock", "out_of_stock", "made_to_order", "coming_soon"] as const;
export const weaveOptions = ["twill_2x2", "plain_1x1", "forged", "unidirectional", "other"] as const;
export const finishOptions = ["gloss", "matte", "satin", "other"] as const;
const publicationStates = ["draft", "published", "unpublished", "archived"] as const;
export const maxProductPhotos = 10;
const maxPhotoBytes = 4 * 1024 * 1024;
const photoTypes = ["image/jpeg", "image/png", "image/webp"];

type FitmentEntry = { modelName: string; years: number[] | null; variant: string | null };
type OwnerPhoto = { id: string; url: string; alt: string };
export type OwnerProduct = {
  id: string;
  slug: string | null;
  state: (typeof publicationStates)[number];
  name: string;
  category: string;
  description: string | null;
  availability: (typeof availabilityOptions)[number] | null;
  stock: number;
  price: number | null;
  leadTime: { minDays: number; maxDays: number } | null;
  weave: (typeof weaveOptions)[number] | null;
  finish: (typeof finishOptions)[number] | null;
  weightGrams: number | null;
  /** Spec values this editor doesn't show; sent back unchanged because a specs PATCH replaces them all. */
  otherSpecs: {
    lengthMm: number | null; widthMm: number | null; heightMm: number | null;
    warranty: { months: number; terms: string | null } | null;
  };
  fitment: { entries: FitmentEntry[]; notes: string | null };
  photos: OwnerPhoto[];
  featured: boolean;
  featuredRank: number | null;
  updatedAt: string | null;
};

function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid product response");
  return value as Record<string, unknown>;
}
function text(value: unknown) {
  if (typeof value !== "string") throw new Error("Invalid product text");
  return value;
}
const optionalText = (value: unknown) => value == null ? null : text(value);
function count(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("Invalid product count");
  return value;
}
function amount(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error("Invalid product number");
  return value;
}
function option<T extends string>(options: readonly T[], value: unknown): T | null {
  if (value == null) return null;
  const match = options.find((entry) => entry === value);
  if (!match) throw new Error("Invalid product option");
  return match;
}

const measure = (value: unknown) => value == null ? null : amount(value);
function warranty(value: unknown) {
  const row = record(value);
  return { months: count(row.months), terms: optionalText(row.terms) };
}
function yearList(value: unknown) {
  if (!Array.isArray(value)) throw new Error("Invalid fitment years");
  return value.map(count);
}

function parseOwnerProduct(value: unknown): OwnerProduct {
  const item = record(value);
  const id = item.id;
  if (!isOrderId(id)) throw new Error("Invalid product id");
  const state = option(publicationStates, item.publicationState);
  if (!state) throw new Error("Invalid publication state");
  const category = item.category == null ? null : record(item.category);
  const price = item.price == null ? null : record(item.price);
  const leadTime = item.leadTime == null ? null : record(item.leadTime);
  const specs = item.specs == null ? null : record(item.specs);
  const dimensions = specs?.dimensions == null ? null : record(specs.dimensions);
  const fitment = record(item.fitment);
  if (!Array.isArray(fitment.entries) || !Array.isArray(item.media)) throw new Error("Invalid product lists");
  return {
    id, slug: optionalText(item.slug), state,
    name: optionalText(item.name) ?? "", category: category ? optionalText(category.name) ?? "" : "",
    description: optionalText(item.description),
    availability: option(availabilityOptions, item.availability), stock: count(item.stock),
    price: price ? amount(price.amount) : null,
    leadTime: leadTime ? { minDays: count(leadTime.minDays), maxDays: count(leadTime.maxDays) } : null,
    weave: option(weaveOptions, specs?.weave), finish: option(finishOptions, specs?.finish),
    weightGrams: dimensions?.weightGrams == null ? null : amount(dimensions.weightGrams),
    otherSpecs: {
      lengthMm: measure(dimensions?.lengthMm), widthMm: measure(dimensions?.widthMm), heightMm: measure(dimensions?.heightMm),
      warranty: specs?.warranty == null ? null : warranty(specs.warranty),
    },
    fitment: {
      notes: optionalText(fitment.notes),
      entries: fitment.entries.map((entry) => {
        const row = record(entry);
        return {
          modelName: text(row.modelName), variant: optionalText(row.variant),
          years: row.years == null ? null : yearList(row.years),
        };
      }),
    },
    photos: item.media.map((entry) => {
      const media = record(entry);
      const id = text(media.id);
      if (!isOrderId(id) && id !== "legacy") throw new Error("Invalid photo id");
      return { id, url: text(media.url), alt: text(media.alt) };
    }),
    featured: item.featured === true,
    featuredRank: item.featuredRank == null ? null : count(item.featuredRank),
    updatedAt: optionalText(item.updatedAt),
  };
}

export const parseProductEnvelope = (value: unknown) => parseOwnerProduct(record(value).product);

/** The stock save's reply. Drafts have no availability yet. */
export function parseSavedStock(value: unknown) {
  const item = record(record(value).product);
  return { stock: count(item.stock), availability: option(availabilityOptions, item.availability) };
}

export function parseOwnerProductPage(value: unknown) {
  const data = record(value);
  const pagination = record(data.pagination);
  if (!Array.isArray(data.products)) throw new Error("Invalid product list");
  return {
    products: data.products.map(parseOwnerProduct),
    page: count(pagination.page), totalPages: count(pagination.totalPages), total: count(pagination.total),
  };
}

/** Why a chosen file can't be uploaded, or null when it can. */
export function photoProblem(file: File) {
  if (!photoTypes.includes(file.type)) return "Use a JPEG, PNG or WebP photo.";
  if (file.size > maxPhotoBytes) return "Photos must be 4 MiB or smaller.";
  return null;
}

/**
 * Uploads one gallery photo with progress (0–1) and resolves to the product with its updated photo
 * list. Uses XMLHttpRequest because fetch can't report upload progress.
 */
export function uploadOwnerPhoto(productId: string, file: File, alt: string, onProgress?: (fraction: number) => void) {
  const body = new FormData();
  body.set("photo", file);
  body.set("alt", alt);
  return new Promise<OwnerProduct>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/owner/products/${productId}/images`);
    xhr.withCredentials = true;
    xhr.timeout = 60000;
    xhr.setRequestHeader("X-Requested-With", "manly-storefront");
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress?.(event.loaded / event.total); };
    const fail = (message: string, status = 502, result?: { code?: unknown; errors?: unknown }) => reject(new AuthError(message, status,
      Array.isArray(result?.errors) ? result.errors.filter((entry): entry is { field: string; message: string } =>
        typeof entry?.field === "string" && typeof entry?.message === "string") : [],
      xhr.getResponseHeader("retry-after"), validRequestId(xhr.getResponseHeader(REQUEST_ID_HEADER)) ?? undefined,
      typeof result?.code === "string" ? result.code : undefined));
    xhr.onload = () => {
      let result: { success?: unknown; message?: unknown; code?: unknown; errors?: unknown; data?: unknown } | null = null;
      try { result = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status < 200 || xhr.status >= 300) {
        fail(typeof result?.message === "string" ? result.message : "We couldn’t upload that photo. Try again.", xhr.status, result ?? undefined);
        return;
      }
      try {
        if (result?.success !== true) throw new Error("Invalid upload response");
        onProgress?.(1);
        resolve(parseProductEnvelope(result.data));
      } catch {
        fail("We couldn’t confirm the upload. Reload the product before trying again.");
      }
    };
    xhr.onerror = () => fail("The upload didn’t reach the workshop service. Check the connection and try again.");
    xhr.ontimeout = () => fail("The upload took too long. Try a smaller photo or a better connection.");
    xhr.send(body);
  });
}

/** "2019, 2021-2023" → [2019, 2021, 2022, 2023]; blank → null (fits every year); bad input → "invalid". */
export function parseYears(input: string): number[] | null | "invalid" {
  const value = input.trim();
  if (!value) return null;
  const years = new Set<number>();
  for (const part of value.split(",").map((entry) => entry.trim()).filter(Boolean)) {
    const match = /^(\d{4})(?:\s*[-–]\s*(\d{4}))?$/.exec(part);
    if (!match) return "invalid";
    const from = Number(match[1]);
    const to = Number(match[2] ?? match[1]);
    if (from < 1950 || to < from || to > 2100 || to - from > 59) return "invalid";
    for (let year = from; year <= to; year += 1) years.add(year);
  }
  return years.size > 60 ? "invalid" : Array.from(years).sort((a, b) => a - b);
}

export function formatYears(years: number[] | null) {
  if (!years?.length) return "";
  const ranges: string[] = [];
  let start = years[0];
  for (let index = 1; index <= years.length; index += 1) {
    if (years[index] === years[index - 1] + 1) continue;
    const end = years[index - 1];
    ranges.push(start === end ? String(start) : `${start}-${end}`);
    start = years[index];
  }
  return ranges.join(", ");
}

/**
 * Asks the server to drop cached catalog data after an owner change, so home, catalog and product
 * pages show it on the next visit. Best effort: the cache also expires on its own within a minute.
 */
export async function refreshStorefront() {
  try {
    await requestApi("owner.revalidate", "/api/owner/revalidate", "POST");
    return true;
  } catch {
    return false;
  }
}
