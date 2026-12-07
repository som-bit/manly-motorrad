import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

export function StatePanel({ title, description, actions, error = false, headingLevel = 2 }: {
  title: string;
  description: string;
  actions?: ReactNode;
  error?: boolean;
  headingLevel?: 1 | 2 | 3;
}) {
  const Heading = (["h1", "h2", "h3"] as const)[headingLevel - 1];
  return <Alert className="store-state" variant={error ? "destructive" : "default"} role={error ? "alert" : undefined}>
    <Heading className="store-state-heading">{title}</Heading>
    <p>{description}</p>
    {actions && <div className="store-state-actions">{actions}</div>}
  </Alert>;
}

export function LoadingRows({ label, count = 2, variant = "product" }: {
  label: string;
  count?: number;
  variant?: "product" | "address" | "review" | "cart" | "wishlist";
}) {
  const savedItem = variant === "cart" || variant === "wishlist";
  return <div className="store-loading" role="status">
    <span className="sr-only">{label}</span>
    {Array.from({ length: count }, (_, index) => <div key={index} className={savedItem ? "store-loading-row customer-loading-row saved-item-skeleton" : "store-loading-row customer-loading-row"} aria-hidden="true">
      <div className="customer-loading-details">
        {savedItem && <Skeleton className="saved-product-media" />}
        {variant === "product" && <Skeleton className="size-14 shrink-0" />}
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className={variant === "address" ? "h-16 w-3/4" : "h-4 w-2/5"} />
          {variant === "review" && <Skeleton className="h-8 w-4/5" />}
        </div>
      </div>
      {variant !== "review" && <Skeleton className={variant === "wishlist" ? "h-11 w-16" : "h-11 w-28"} />}
    </div>)}
  </div>;
}
