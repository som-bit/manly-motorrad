import { AuthError, requestApi } from "@/lib/auth-client";
import { fetchBrowserApi } from "@/lib/browser-api";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import { isOrderId } from "@/lib/storefront-validation";

// Owner product editing: strict parsers for /api/owner/products and the photo upload client.
// Contract: backend docs/openapi.json (OwnerProduct, OwnerProductPatch, product images).

export const availabilityOptions = ["in_stock", "out_of_stock", "made_to_order", "coming_soon"] as const;
export const weaveOptions = ["twill_2x2", "plain_1x1", "forged", "unidirectional", "other"] as const;
export const finishOptions = ["gloss", "matte", "satin", "other"] as const;
export const publicationStates = ["draft", "published", "unpublished", "archived"] as const;
export const maxProductPhotos = 10;
export const maxPhotoBytes = 4 * 1024 * 1024;
export const photoTypes = ["image/jpeg", "image/png", "image/webp"];

export type FitmentEntry = { modelName: string; years: number[] | null; variant: string | null };
export type OwnerPhoto = { id: string; url: string; alt: string };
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

export function parseOwnerProduct(value: unknown): OwnerProduct {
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
    updatedAt: optionalText(item.updatedAt),
  };
}

export const parseProductEnvelope = (value: unknown) => parseOwnerProduct(record(value).product);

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

/** Uploads one gallery photo; resolves to the product with its updated photo list. */
export async function uploadOwnerPhoto(productId: string, file: File, alt: string, signal?: AbortSignal) {
  const body = new FormData();
  body.set("photo", file);
  body.set("alt", alt);
  let requestId: string | undefined;
  try {
    const response = await fetchBrowserApi("owner.images.add", `/api/owner/products/${productId}/images`, {
      method: "POST", credentials: "include", cache: "no-store",
      headers: { "X-Requested-With": "manly-storefront" }, body,
      signal: signal ?? AbortSignal.timeout(60000),
    });
    requestId = validRequestId(response.headers.get(REQUEST_ID_HEADER)) ?? undefined;
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new AuthError(typeof result?.message === "string" ? result.message : "We couldn’t upload that photo. Try again.",
        response.status, [], response.headers.get("retry-after"), requestId, typeof result?.code === "string" ? result.code : undefined);
    }
    if (result?.success !== true) throw new Error("Invalid upload response");
    return parseProductEnvelope(result.data);
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError("We couldn’t confirm the upload. Reload the product before trying again.", 502, [], null, requestId);
  }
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

export type DetailsDraft = {
  name: string; category: string; description: string; availability: string;
  minDays: string; maxDays: string; weave: string; finish: string; weight: string;
  fitment: { modelName: string; years: string; variant: string }[]; fitmentNotes: string;
};

export function detailsDraft(product: OwnerProduct): DetailsDraft {
  return {
    name: product.name, category: product.category, description: product.description ?? "",
    availability: product.availability ?? "", minDays: product.leadTime ? String(product.leadTime.minDays) : "",
    maxDays: product.leadTime ? String(product.leadTime.maxDays) : "", weave: product.weave ?? "", finish: product.finish ?? "",
    weight: product.weightGrams == null ? "" : String(product.weightGrams),
    fitment: product.fitment.entries.map((entry) => ({ modelName: entry.modelName, years: formatYears(entry.years), variant: entry.variant ?? "" })),
    fitmentNotes: product.fitment.notes ?? "",
  };
}

type FieldProblem = { field: string; message: string };

/** Builds the OwnerProductPatch body, or the field problems to show instead. */
export function detailsPatch(draft: DetailsDraft, product: OwnerProduct): { body: Record<string, unknown> } | { problems: FieldProblem[] } {
  const problems: FieldProblem[] = [];
  const min = draft.minDays.trim();
  const max = draft.maxDays.trim();
  if (Boolean(min) !== Boolean(max)) problems.push({ field: "leadTime", message: "Enter both lead times, or leave both blank." });
  else if (min && Number(max) < Number(min)) problems.push({ field: "leadTime", message: "The maximum can’t be less than the minimum." });
  const weight = draft.weight.trim();
  if (weight && !(Number(weight) >= 0 && Number(weight) <= 100000)) problems.push({ field: "weight", message: "Enter a weight from 0 to 100,000 g." });
  const entries = draft.fitment.filter((entry) => entry.modelName.trim()).map((entry, index) => {
    const years = parseYears(entry.years);
    if (years === "invalid") problems.push({ field: `fitment.${index}`, message: "Write years like 2019, 2021-2023." });
    return { modelName: entry.modelName.trim(), years: years === "invalid" ? null : years, variant: entry.variant.trim() || null };
  });
  if (problems.length) return { problems };
  const { warranty: savedWarranty, ...dimensions } = product.otherSpecs;
  return {
    body: {
      expectedUpdatedAt: product.updatedAt,
      name: draft.name.trim(), category: draft.category.trim(), description: draft.description.trim(),
      ...(draft.availability && { availability: draft.availability }),
      leadTime: min ? { minDays: Number(min), maxDays: Number(max) } : null,
      specs: {
        weave: draft.weave || null, finish: draft.finish || null,
        dimensions: { ...dimensions, weightGrams: weight ? Number(weight) : null },
        warranty: savedWarranty,
      },
      fitment: { entries, notes: draft.fitmentNotes.trim() || null },
    },
  };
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
