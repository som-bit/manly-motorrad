import { Skeleton } from "@/components/ui/skeleton";

export default function CatalogLoading() {
  return (
    <main id="main-content" className="collection-page" tabIndex={-1}>
      <div className="collection-heading">
        <p className="eyebrow"><span className="accent-line" />Collection</p>
        <h1>Parts catalog</h1>
        <p>Browse by motorcycle model and part category.</p>
      </div>
      <p className="sr-only" role="status">Loading the parts catalog</p>
      <div className="catalog-filters" aria-hidden="true">
        <div className="grid gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="grid gap-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="catalog-filter-actions">
          <Skeleton className="h-11 w-28" />
        </div>
      </div>
      <div className="catalog-results-bar"><Skeleton className="h-5 w-24" /></div>
      <div className="product-grid" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div className="product-card editorial-card" key={index}>
            <div className="product-visual"><Skeleton className="h-full w-full rounded-none" /></div>
            <div className="product-info grid gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
