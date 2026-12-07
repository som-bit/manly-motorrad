import { Skeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <main id="main-content" className="product-detail-page" tabIndex={-1}>
      <p className="sr-only" role="status">Loading product details</p>
      <div className="product-breadcrumb"><Skeleton className="h-5 w-48" /></div>
      <div className="product-detail-grid" aria-hidden="true">
        <div className="product-detail-heading grid gap-4"><Skeleton className="h-4 w-28" /><Skeleton className="h-12 w-4/5" /></div>
        <div className="product-detail-media">
          <div className="detail-photo-stage corner-frame"><Skeleton className="h-full w-full rounded-none" /></div>
          <Skeleton className="mt-4 h-4 w-36" />
        </div>
        <div className="product-detail-copy product-buy-panel grid gap-3">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-3 h-12 w-36" />
          <Skeleton className="h-11 w-32" />
          <Skeleton className="mt-3 h-6 w-40" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    </main>
  );
}
