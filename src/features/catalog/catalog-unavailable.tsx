"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/api/browser";

export function CatalogUnavailable({ requestId, page = "catalog", headingLevel = 2 }: {
  requestId?: string;
  page?: "catalog" | "product";
  headingLevel?: 1 | 2 | 3;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const product = page === "product";

  function retry() {
    if (pending) return;
    logBrowserEvent("ui.catalog_retry", requestId);
    startTransition(() => router.refresh());
  }

  return (
    <>
      <div aria-busy={pending}>
        <StatePanel
          error
          headingLevel={headingLevel}
          title={product ? "We can’t load this part right now." : "We can’t load the catalog right now."}
          description="The fault is on our side. Try again in a minute."
          actions={
            <Button aria-disabled={pending} onClick={retry}>{pending ? "Retrying…" : "Try again"}</Button>
          }
        />
      </div>
      <p className="sr-only" role="status">{pending ? (product ? "Loading part details" : "Loading the parts catalog") : ""}</p>
    </>
  );
}
