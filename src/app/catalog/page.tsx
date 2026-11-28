import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { CatalogNotice } from "@/components/site-chrome";
import { catalogSearch, readCatalogQuery, type PageQuery } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-client";
import { CatalogUnavailable } from "@/components/catalog-unavailable";

export const metadata: Metadata = { title: "Parts catalog | Manly Motorrad" };

export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  const query = readCatalogQuery(await searchParams);
  const response = await getCatalog(query);
  if (response.status === "invalid-filter") return <main id="main-content" className="collection-page"><section className="empty-results" aria-labelledby="invalid-filter-title"><h2 id="invalid-filter-title">This filter link is no longer valid.</h2><p>Clear the filters to browse the current catalogue and choose from its available filters.</p><Link className="primary-link" href="/catalog">Clear filters <span aria-hidden="true">→</span></Link></section></main>;
  if (response.status !== "ok") return <main id="main-content" className="collection-page"><CatalogUnavailable /></main>;
  const catalog = response.data;
  const results = catalog.products;
  const motorcycleModels = catalog.filters.models;
  const partCategories = catalog.filters.categories;
  const { pagination } = catalog;
  return (
    <main id="main-content" className="collection-page">
      <div className="collection-heading">
        <p className="eyebrow"><span className="accent-line" /> THE PARTS COLLECTION</p>
        <h1>Built for <span>your ride.</span></h1>
        <p>Find the details that make it yours. Start with your motorcycle.</p>
      </div>
      <form className="catalog-filters" action="/catalog" method="get" aria-label="Filter parts">
        <label htmlFor="model">Motorcycle model<select id="model" name="model" defaultValue={query.model ?? ""} key={`model-${query.model}`}>
          <option value="">All motorcycles</option>
          {query.model && !motorcycleModels.some((model) => model.value === query.model) && <option value={query.model}>{query.model} (unknown)</option>}
          {motorcycleModels.map((model) => <option key={model.value} value={model.value}>{model.name} ({model.count})</option>)}
        </select></label>
        <label htmlFor="category">Part category<select id="category" name="category" defaultValue={query.category ?? ""} key={`category-${query.category}`}>
          <option value="">All categories</option>
          {query.category && !partCategories.some((category) => category.value === query.category) && <option value={query.category}>{query.category} (unknown)</option>}
          {partCategories.map((category) => <option key={category.value} value={category.value}>{category.name} ({category.count})</option>)}
        </select></label>
        <button className="primary-link filter-submit" type="submit">Apply filters <span aria-hidden="true">↓</span></button>
        <Link className="clear-filters" href="/catalog">Clear all</Link>
      </form>
      <div className="results-summary"><p role="status">{pagination.total} of {catalog.total} parts{query.model || query.category ? " · filtered results" : catalog.mode === "preview" ? " · café-racer panels first" : " · published parts"}</p><span>DETAILS MAKE THE DIFFERENCE</span></div>
      <CatalogNotice preview={catalog.mode === "preview"} />
      {results.length ? <div className="product-grid catalog-results">{results.map((product, index) => <ProductCard key={product.id} product={product} index={index} query={query} />)}</div> : (
        <section className="empty-results" aria-labelledby="empty-title"><span className="empty-mark" aria-hidden="true">↗</span><h2 id="empty-title">{catalog.total === 0 ? "No parts to show yet." : pagination.total > 0 ? "No parts on this page." : "No parts in this combination."}</h2><p>Try another motorcycle or category, or clear the filters to explore every part.</p><Link className="primary-link" href="/catalog">Clear all filters <span aria-hidden="true">→</span></Link></section>
      )}
      {(pagination.totalPages > 1 || pagination.page > 1) && <nav className="catalog-pagination" aria-label="Catalogue pages">
        {pagination.page > 1 && <Link className="primary-link" href={`/catalog${catalogSearch({ ...query, page: pagination.page - 1 })}`}>← Previous</Link>}
        <span>Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
        {pagination.page < pagination.totalPages && <Link className="primary-link" href={`/catalog${catalogSearch({ ...query, page: pagination.page + 1 })}`}>Next →</Link>}
      </nav>}
    </main>
  );
}
