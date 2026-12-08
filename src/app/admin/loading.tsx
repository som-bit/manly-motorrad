import { LoadingRows } from "@/components/storefront-state";
import { Skeleton } from "@/components/ui/skeleton";

// Covers every /admin route while the server checks the owner session and reads workshop data.
export default function WorkshopLoading() {
  return (
    <main id="main-content" className="shopping-page workshop" tabIndex={-1}>
      <header className="shopping-heading">
        <p className="eyebrow">Workshop</p>
        <Skeleton className="h-12 w-64" aria-hidden="true" />
      </header>
      <LoadingRows label="Loading the workshop" count={3} />
    </main>
  );
}
