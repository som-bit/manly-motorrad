import type { Metadata } from "next";
import Link from "next/link";
import { CatalogFilterForm } from "@/features/catalog/catalog-filters";
import { CatalogUnavailable } from "@/features/catalog/catalog-unavailable";
import { ProductCard } from "@/features/catalog/product-card";
import { CatalogNotice } from "@/components/site-chrome";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { WishlistControls } from "@/features/cart/wishlist-control";
import { catalogSearch, readCatalogQuery, type CatalogQuery, type PageQuery } from "@/lib/catalog";
import { getCatalog, type CatalogListing } from "@/lib/api/catalog";

export const metadata: Metadata = { title: "Parts catalog", description: "Carbon fibre parts for classic motorcycles, filtered by your bike.", alternates: { canonical: "/catalog" } };
export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  const query = readCatalogQuery(await searchParams);
  const response = await getCatalog(query);

  return (
    <main id="main-content" className="collection-page" tabIndex={-1}>
      <div className="collection-heading">
        <p className="eyebrow">The catalog</p>
        <h1>Parts catalog</h1>
        <p>Everything we make, sorted by bike. Pick yours to see what fits.</p>
      </div>
      {response.status === "ok" && <CatalogResults catalog={response.data} query={query} />}
      {response.status === "invalid-filter" && (
        <StatePanel title="That filter link has gone stale." description="The bikes or categories in it have changed. Clear it and pick again." actions={
          <Button asChild variant="outline"><Link href="/catalog">Clear filters</Link></Button>
        } />
      )}
      {response.status === "unavailable" && <CatalogUnavailable requestId={response.requestId} />}
    </main>
  );
}

function CatalogResults({ catalog, query }: { catalog: CatalogListing; query: CatalogQuery }) {
  const { products, pagination, filters } = catalog;
  const filtered = Boolean(query.model || query.category);
  const outOfRange = pagination.total > 0 && pagination.page > pagination.totalPages;
  const noMatches = !products.length && catalog.total > 0 && !outOfRange;
  const firstPageHref = "/catalog" + catalogSearch({ ...query, page: 1 });
  const resultCount = filtered
    ? `${pagination.total} of ${catalog.total} parts`
    : `${pagination.total} ${pagination.total === 1 ? "part" : "parts"}`;
  const modelName = query.model ? filters.models.find(({ value }) => value === query.model)?.name ?? "Unknown motorcycle" : undefined;
  const categoryName = query.category ? filters.categories.find(({ value }) => value === query.category)?.name ?? "Unknown category" : undefined;
  const selection = [modelName, categoryName].filter(Boolean).join(" · ");
  const cards = (
    <div className="product-grid" data-reveal="stagger" suppressHydrationWarning>
      {products.map((product, index) => <ProductCard key={product.id} product={product} index={index} query={query} />)}
    </div>
  );

  return (
    <>
      <CatalogFilterForm>
        <Field>
          <FieldLabel htmlFor="model">Motorcycle model</FieldLabel>
          <NativeSelect id="model" name="model" defaultValue={query.model ?? ""} key={query.model ?? ""}>
            <option value="">All motorcycles</option>
            {query.model && !filters.models.some(({ value }) => value === query.model) && <option value={query.model}>Unknown motorcycle</option>}
            {filters.models.map(({ value, name, count }) => <option key={value} value={value}>{name} ({count})</option>)}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="category">Part category</FieldLabel>
          <NativeSelect id="category" name="category" defaultValue={query.category ?? ""} key={query.category ?? ""}>
            <option value="">All categories</option>
            {query.category && !filters.categories.some(({ value }) => value === query.category) && <option value={query.category}>Unknown category</option>}
            {filters.categories.map(({ value, name, count }) => <option key={value} value={value}>{name} ({count})</option>)}
          </NativeSelect>
        </Field>
        <div className="catalog-filter-actions">
          <Button type="submit">Show parts</Button>
        </div>
      </CatalogFilterForm>
      <div className="catalog-results-bar">
        <p className="results-summary" role="status">
          <strong>{resultCount}</strong>
          {selection && <span>{selection}</span>}
        </p>
        {filtered && !noMatches && <Button asChild variant="ghost" size="sm"><Link href="/catalog">Clear filters</Link></Button>}
      </div>
      {products.length > 0 && (
        <WishlistControls next={"/catalog" + catalogSearch(query)}>{cards}</WishlistControls>
      )}
      {!products.length && catalog.total === 0 && <StatePanel title="Nothing listed yet." description="The workshop is between batches. Check back soon, or ask us to make the part you need." />}
      {!products.length && outOfRange && <StatePanel title="Nothing on this page." description="The list is shorter than the link expects. Start from page one." actions={
        <Button asChild variant="outline"><Link href={firstPageHref}>First page</Link></Button>
      } />}
      {noMatches && <StatePanel title="Nothing for that combination yet." description="Try another bike or category, or ask us to make it." actions={<>
        <Button asChild><Link href="/enquiries/new">Request a custom part</Link></Button>
        <Button asChild variant="outline"><Link href="/catalog">Clear filters</Link></Button>
      </>} />}
      {!outOfRange && pagination.totalPages > 1 && (
        <nav className="catalog-pagination" aria-label="Catalog pages">
          {pagination.page > 1 && <Button asChild variant="outline">
            <Link rel="prev" href={"/catalog" + catalogSearch({ ...query, page: pagination.page - 1 })}><span aria-hidden="true">←</span> Previous</Link>
          </Button>}
          <span className="catalog-page-indicator">Page {pagination.page} of {pagination.totalPages}</span>
          {pagination.page < pagination.totalPages && <Button asChild variant="outline">
            <Link rel="next" href={"/catalog" + catalogSearch({ ...query, page: pagination.page + 1 })}>Next <span aria-hidden="true">→</span></Link>
          </Button>}
        </nav>
      )}
      {products.length > 0 && <CatalogNotice />}
    </>
  );
}
