import type { AuthError } from "@/lib/auth-client";
import { formatYears, parseYears, type OwnerProduct } from "@/lib/owner-products";

// Owner product editor: form drafts, PATCH bodies, the publish checklist and backend-error mapping.
// Backend contract: OwnerProductPatch, …/price, …/stock in manly_motorrad_backend docs/openapi.json.

export type FieldErrors = Record<string, string>;

const stateLabels: Record<OwnerProduct["state"], string> = {
  draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived",
};

export function statusLabel(state: OwnerProduct["state"]) {
  return stateLabels[state];
}

/** Maps a backend error path to the input it belongs to; null means show it in the step's alert. */
export function inputFor(field: string): string | null {
  const direct: Record<string, string> = {
    name: "name", category: "category", description: "description", availability: "availability",
    leadTime: "minDays", "leadTime.minDays": "minDays", "leadTime.maxDays": "maxDays",
    amount: "price", expectedAmount: "price", price: "price", stock: "stock", expectedStock: "stock",
    "specs.weave": "weave", "specs.finish": "finish", "specs.dimensions.weightGrams": "weight", "specs.dimensions": "weight",
    "fitment.notes": "fitment-notes", featured: "featured", featuredRank: "featuredRank", photo: "photos", alt: "photos",
  };
  if (direct[field]) return direct[field];
  const fitment = /^fitment\.entries\.(\d+)(?:\.(modelName|years|variant))?/.exec(field);
  if (fitment) return `fit-${fitment[2] === "years" ? "years" : fitment[2] === "variant" ? "variant" : "model"}-${fitment[1]}`;
  return null;
}

/** Splits a backend error into messages beside their inputs and the rest for the step alert. */
export function splitErrors(error: AuthError): { fields: FieldErrors; general: string | null } {
  const fields: FieldErrors = {};
  const loose: string[] = [];
  for (const entry of error.fields) {
    const id = inputFor(entry.field);
    if (id && !fields[id]) fields[id] = entry.message;
    else if (!id) loose.push(entry.message);
  }
  const conflict = error.status === 409 && error.fields.some((entry) => entry.field === "expectedUpdatedAt");
  const general = conflict ? "This product changed since you opened it. Reload the page, then make your change again."
    : loose.length ? `${error.message}: ${loose.join(" ")}`
    : Object.keys(fields).length ? null : error.message;
  return { fields, general };
}

// ---------- Step 2: details ----------
export type DetailsDraft = {
  name: string; category: string; description: string; price: string; availability: string; stock: string; minDays: string; maxDays: string;
};

export function detailsDraft(product: OwnerProduct): DetailsDraft {
  return {
    name: product.name, category: product.category, description: product.description ?? "",
    price: product.price == null ? "" : String(product.price), availability: product.availability ?? "", stock: String(product.stock),
    minDays: product.leadTime ? String(product.leadTime.minDays) : "", maxDays: product.leadTime ? String(product.leadTime.maxDays) : "",
  };
}

export type DetailsPlan = { price: number | null; stock: number | null; patch: Record<string, unknown> | null };

/**
 * What to send for the details step, in order: price, then stock, then the product fields, so
 * "In stock" never reaches the backend before the stock it needs. Problems are keyed by input id.
 */
export function detailsPlan(draft: DetailsDraft, product: OwnerProduct): { plan: DetailsPlan } | { problems: FieldErrors } {
  const problems: FieldErrors = {};
  const name = draft.name.trim();
  const category = draft.category.trim();
  if (!name) problems.name = "Give the part a name.";
  if (!category) problems.category = "Choose or type a category.";
  const priceText = draft.price.trim();
  const price = priceText ? Number(priceText) : null;
  if (price !== null && (price > 9_999_999_999.99 || !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(priceText))) {
    problems.price = "Enter a rupee amount from 0 to 9,999,999,999.99 with at most two decimals.";
  }
  if (price === null && product.price !== null) problems.price = "A saved price can be changed but not cleared.";
  const stock = Number(draft.stock.trim());
  if (!/^\d+$/.test(draft.stock.trim()) || stock > 100000) problems.stock = "Enter a whole number of units.";
  if (draft.availability === "in_stock" && stock < 1) problems.stock = "“In stock” needs at least 1 unit. Set the stock, or choose Made to order.";
  const min = draft.minDays.trim();
  const max = draft.maxDays.trim();
  if (Boolean(min) !== Boolean(max)) problems.minDays = "Enter both lead times, or leave both blank.";
  else if (min && Number(max) < Number(min)) problems.minDays = "The longest lead time can’t be shorter than the shortest.";
  if (draft.availability === "made_to_order" && !min) problems.minDays = "Made-to-order parts need a lead time.";
  if (Object.keys(problems).length) return { problems };

  const patch: Record<string, unknown> = {};
  if (name !== product.name) patch.name = name;
  if (category !== product.category) patch.category = category;
  if (draft.description.trim() !== (product.description ?? "")) patch.description = draft.description.trim();
  if (draft.availability && draft.availability !== product.availability) patch.availability = draft.availability;
  const leadTime = min ? { minDays: Number(min), maxDays: Number(max) } : null;
  if (JSON.stringify(leadTime) !== JSON.stringify(product.leadTime)) patch.leadTime = leadTime;
  return { plan: {
    price: price !== null && price !== product.price ? price : null,
    stock: stock !== product.stock ? stock : null,
    patch: Object.keys(patch).length ? patch : null,
  } };
}

// ---------- Step 4: fitment and specs ----------
export type SpecsDraft = {
  weave: string; finish: string; weight: string;
  fitment: { modelName: string; years: string; variant: string }[]; fitmentNotes: string;
};

export function specsDraft(product: OwnerProduct): SpecsDraft {
  return {
    weave: product.weave ?? "", finish: product.finish ?? "", weight: product.weightGrams == null ? "" : String(product.weightGrams),
    fitment: product.fitment.entries.map((entry) => ({ modelName: entry.modelName, years: formatYears(entry.years), variant: entry.variant ?? "" })),
    fitmentNotes: product.fitment.notes ?? "",
  };
}

/** The specs + fitment PATCH. Specs replace as a whole, so unseen dimensions and warranty are sent back. */
export function specsPatch(draft: SpecsDraft, product: OwnerProduct): { body: Record<string, unknown> } | { problems: FieldErrors } {
  const problems: FieldErrors = {};
  const weight = draft.weight.trim();
  if (weight && !(Number(weight) >= 0 && Number(weight) <= 100000)) problems.weight = "Enter a weight from 0 to 100,000 g.";
  const entries = draft.fitment.flatMap((entry, index) => {
    const modelName = entry.modelName.trim();
    if (!modelName) {
      if (entry.years.trim() || entry.variant.trim()) problems[`fit-model-${index}`] = "Name the bike, or remove this row.";
      return [];
    }
    const years = parseYears(entry.years);
    if (years === "invalid") problems[`fit-years-${index}`] = "Write years like 2019, 2021-2023.";
    return [{ modelName, years: years === "invalid" ? null : years, variant: entry.variant.trim() || null }];
  });
  if (Object.keys(problems).length) return { problems };
  const { warranty, ...dimensions } = product.otherSpecs;
  return { body: {
    expectedUpdatedAt: product.updatedAt,
    specs: { weave: draft.weave || null, finish: draft.finish || null, dimensions: { ...dimensions, weightGrams: weight ? Number(weight) : null }, warranty },
    fitment: { entries, notes: draft.fitmentNotes.trim() || null },
  } };
}

// ---------- Step 5: review ----------
export type ChecklistItem = { label: string; done: boolean; step: number };

/** What a product needs before it can go on sale. Publish stays disabled until every item is done. */
export function publishChecklist(product: OwnerProduct): ChecklistItem[] {
  const onRequest = product.availability === "made_to_order" || product.availability === "coming_soon";
  return [
    { label: "Name", done: Boolean(product.name.trim()), step: 1 },
    { label: "Category", done: Boolean(product.category.trim()), step: 1 },
    { label: "Description", done: Boolean(product.description?.trim()), step: 1 },
    { label: "Availability", done: product.availability !== null, step: 1 },
    { label: onRequest ? "Price (optional for made to order)" : "Price", done: onRequest || product.price !== null, step: 1 },
    ...(product.availability === "in_stock" ? [{ label: "Stock of at least 1", done: product.stock > 0, step: 1 }] : []),
    ...(product.availability === "made_to_order" ? [{ label: "Lead time", done: product.leadTime !== null, step: 1 }] : []),
    { label: "At least one photo", done: product.photos.length > 0, step: 2 },
  ];
}
