import { products, type SampleProduct } from "@/data/products";

export type ProductPhoto = { src: string; alt: string; credit: { name: string; url?: string } };
export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  illustration: SampleProduct["illustration"];
  slug: string;
  models: string[];
  photos: ProductPhoto[];
  isSample: boolean;
  mode: "preview" | "api";
  price?: { amount: number; currency: string } | null;
  availability?: string | null;
  leadTime?: { minDays: number; maxDays: number; note: string | null } | null;
  description?: string | null;
  fitment?: { status: string; entries: { model: string; modelName: string; years: number[] | null; variant: string | null }[]; notes: string | null };
  installationNotes?: string | null;
  reference?: string;
  instagramUrl?: string | null;
  instagramCredit?: string | null;
  instagramEmbedEnabled?: boolean;
};

const slugs: Record<string, string> = {
  "re-cafe-side-panels": "carbon-cafe-racer-side-panels",
  "re-scram-exhaust": "scram-exhaust-assembly",
  "re-custom-upper-tree": "custom-upper-tree",
  "re-carbon-heel-guard": "carbon-fibre-heel-guard",
  "re-interceptor-vented-side-panels": "interceptor-vented-carbon-side-panels",
  "sample-01": "sample-carbon-front-fender",
  "sample-02": "sample-carbon-tank-cover",
  "sample-03": "sample-carbon-heel-guards",
  "sample-04": "sample-carbon-rear-hugger",
  "sample-05": "sample-carbon-side-panels",
  "sample-06": "sample-carbon-chain-guard",
};

// Local storefront metadata; sample fitment never becomes verified fitment.
export const catalogProducts: CatalogProduct[] = products.map((product) => ({
  id: product.id,
  name: product.name,
  category: product.category,
  illustration: product.illustration,
  slug: slugs[product.id] ?? product.id,
  isSample: product.id.startsWith("sample-"),
  mode: "preview",
  reference: product.reference,
  photos: product.photo ? [{ src: product.photo.src, alt: product.photo.alt, credit: { name: `@${product.photo.creator} · slide ${product.photo.slide}`, url: `${product.photo.source}?img_index=${product.photo.slide}` } }] : [],
  models: product.fitment.split(" · ").filter((model) => model && !/^\d{4}/.test(model)).map((model) =>
    model === "Continental GT 650" ? "Royal Enfield Continental GT 650" : model
  ),
}));

export const motorcycleModels = Array.from(new Set(catalogProducts.flatMap((p) => p.models)));
export const partCategories = Array.from(new Set(catalogProducts.map((p) => p.category)));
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

export function filterProducts(query: CatalogQuery) {
  return catalogProducts.filter((product) =>
    (!query.model || product.models.includes(query.model)) &&
    (!query.category || product.category === query.category)
  );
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
    default: return "Confirm availability with Manly Motorrad";
  }
}
