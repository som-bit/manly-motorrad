// Catalog types and pure helpers. Every product, photo and detail comes from the owner's uploads via the API.

export type ProductPhoto = { src: string; alt: string; credit: { name: string; url?: string } };
export type ProductSpecs = { weave: string | null; finish: string | null; weightGrams: number | null };
export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  slug: string;
  models: string[];
  photos: ProductPhoto[];
  price?: { amount: number; currency: string } | null;
  featured?: boolean;
  availability?: string | null;
  leadTime?: { minDays: number; maxDays: number; note: string | null } | null;
  description?: string | null;
  fitment?: { status: string; entries: { model: string; modelName: string; years: number[] | null; variant: string | null }[]; notes: string | null };
  specs?: ProductSpecs | null;
  installationNotes?: string | null;
  instagramUrl?: string | null;
  instagramCredit?: string | null;
  instagramEmbedEnabled?: boolean;
};

export type CatalogQuery = { model?: string; category?: string; page?: number };
export type PageQuery = Record<string, string | string[] | undefined>;

export function readCatalogQuery(query: PageQuery): CatalogQuery {
  return {
    model: typeof query.model === "string" ? query.model : undefined,
    category: typeof query.category === "string" ? query.category : undefined,
    page: typeof query.page === "string" && /^[1-9]\d*$/.test(query.page) && Number.isSafeInteger(Number(query.page)) ? Number(query.page) : undefined,
  };
}

export function catalogSearch(query: CatalogQuery) {
  const params = new URLSearchParams();
  if (query.model) params.set("model", query.model);
  if (query.category) params.set("category", query.category);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  return params.size ? `?${params.toString()}` : "";
}

export function productPhotos(product: CatalogProduct): ProductPhoto[] {
  const photos = product.photos;
  return photos.filter((photo, index) => photos.findIndex((p) => p.src === photo.src) === index);
}

export function productPrice(product: CatalogProduct) {
  return product.price ? new Intl.NumberFormat("en-IN", { style: "currency", currency: product.price.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.price.amount) : "Price on request";
}

export function productAvailability(product: CatalogProduct) {
  switch (product.availability) {
    case "in_stock": return "In stock";
    case "out_of_stock": return "Out of stock";
    case "made_to_order": return "Made to order";
    case "coming_soon": return "Coming soon";
    default: return "Ask us about availability";
  }
}

export const weaveLabels: Record<string, string> = { twill_2x2: "2×2 twill", plain_1x1: "1×1 plain", forged: "Forged", unidirectional: "Unidirectional", other: "Other" };
export const finishLabels: Record<string, string> = { gloss: "Gloss", matte: "Matte", satin: "Satin", other: "Other" };

/** Spec rows the owner has filled in; empty when none are set. */
export function productSpecRows(specs: ProductSpecs | null | undefined) {
  if (!specs) return [];
  const rows: { label: string; value: string }[] = [];
  if (specs.weave) rows.push({ label: "Weave", value: weaveLabels[specs.weave] ?? specs.weave });
  if (specs.finish) rows.push({ label: "Finish", value: finishLabels[specs.finish] ?? specs.finish });
  if (specs.weightGrams != null) rows.push({ label: "Weight", value: `${new Intl.NumberFormat("en-IN").format(specs.weightGrams)} g` });
  return rows;
}
