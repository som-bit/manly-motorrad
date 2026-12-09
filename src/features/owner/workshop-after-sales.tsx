"use client";

import Link from "next/link";
import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useOwnerList } from "@/features/owner/use-owner-action";
import { workshopDate } from "@/features/owner/owner-format";
import {
  kindLabel, ownerAfterSalesHref, ownerAfterSalesPath, parseOwnerAfterSalesList, reasonLabel, requestKinds, requestStatusLabel, requestStatuses,
} from "@/lib/api/owner-after-sales";

/** After-sales requests (cancellations, returns, exchanges, warranty claims), newest first. */
export function WorkshopAfterSales() {
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("requested");
  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (status) params.set("status", status);
  const { items, nextCursor, error, busy, loadMore, retry } = useOwnerList("owner.after_sales.list", ownerAfterSalesPath, params.toString(), parseOwnerAfterSalesList);
  if (error?.status === 403) return <AccessDenied />;
  return <>
    <div className="owner-filters customer-surface">
      <label>Status<NativeSelect value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All statuses</option>
        {requestStatuses.map((value) => <option key={value} value={value}>{requestStatusLabel[value]}</option>)}
      </NativeSelect></label>
      <label>Type<NativeSelect value={kind} onChange={(event) => setKind(event.target.value)}>
        <option value="">All types</option>
        {requestKinds.map((value) => <option key={value} value={value}>{kindLabel[value]}</option>)}
      </NativeSelect></label>
    </div>
    <section className="customer-surface owner-order-results" aria-label="After-sales requests">
      {!items && !error && <LoadingRows label="Loading requests" />}
      <ApiFeedback error={error} next="/admin/after-sales" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">{items.map((request) => <li key={request.id}>
        <div>
          <Link className="order-link" href={ownerAfterSalesHref(request.id)}>{kindLabel[request.kind]}: {request.items.map((item) => `${item.name} ×${item.quantity}`).join(", ")}</Link>
          <p className="field-help">{reasonLabel[request.reason]} · {workshopDate(request.createdAt)}</p>
        </div>
        <span className="order-status" data-status={request.status}>{requestStatusLabel[request.status]}</span>
      </li>)}</ul> : <p>No requests match these filters.</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    </section>
  </>;
}
