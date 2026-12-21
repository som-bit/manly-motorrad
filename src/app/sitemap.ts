import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/api/catalog";
import { siteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

const staticPaths = ["", "/catalog", "/about", "/terms", "/privacy", "/refund-policy", "/shipping-policy", "/contact"];

/** Home, catalogue, policies and every published product (read page by page from the catalogue API). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({ url: siteOrigin + path }));
  for (let page = 1, pages = 1; page <= pages && page <= 100; page += 1) {
    const result = await getCatalog({ page });
    if (result.status !== "ok") break;
    pages = result.data.pagination.totalPages;
    for (const product of result.data.products) entries.push({ url: `${siteOrigin}/products/${product.slug}` });
  }
  return entries;
}
