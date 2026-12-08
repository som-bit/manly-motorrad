"use client";

import Form from "next/form";
import type { ReactNode } from "react";
import { logBrowserEvent } from "@/lib/api/browser";

export function CatalogFilterForm({ children, className = "catalog-filters" }: { children: ReactNode; className?: string }) {
  return (
    <Form
      className={className}
      action="/catalog"
      aria-label="Filter parts"
      onSubmit={() => logBrowserEvent("ui.catalog_filter_apply")}
    >
      {children}
    </Form>
  );
}

