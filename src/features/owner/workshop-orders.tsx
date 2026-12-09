"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessDenied, useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { orderStatusLabel } from "@/features/checkout/order-summary";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { AuthError } from "@/lib/api/client";
import { formatPaise, orderStatuses } from "@/lib/api/customer";
import { fulfillmentStatuses, type FulfillmentStatus } from "@/lib/api/orders";
import {
  ownerFeedback, ownerOrderHref, ownerOrdersPath, ownerRequest, parseOwnerOrders,
} from "@/lib/api/owner";

export const fulfillmentLabel: Record<FulfillmentStatus, string> = {
  unfulfilled: "Unfulfilled", packed: "Packed", shipped: "Shipped", delivered: "Delivered",
};
const orderDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export function WorkshopOrders() {
  const [status, setStatus] = useState("");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const filters = new URLSearchParams({ limit: "20" });
  if (status) filters.set("status", status);
  if (fulfillmentStatus) filters.set("fulfillmentStatus", fulfillmentStatus);
  const query = filters.toString();
  return <>
    <div className="owner-filters customer-surface">
      <label>Payment status<NativeSelect value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All payments</option>
        {orderStatuses.map((value) => <option key={value} value={value}>{orderStatusLabel[value]}</option>)}
      </NativeSelect></label>
      <label>Fulfillment status<NativeSelect value={fulfillmentStatus} onChange={(event) => setFulfillmentStatus(event.target.value)}>
        <option value="">All fulfillment</option>
        {fulfillmentStatuses.map((value) => <option key={value} value={value}>{fulfillmentLabel[value]}</option>)}
      </NativeSelect></label>
    </div>
    <OwnerOrderResults key={query} query={query} />
  </>;
}

function OwnerOrderResults({ query }: { query: string }) {
  const { reload } = useSession();
  const task = useRef<AbortController | null>(null);
  const [page, setPage] = useState<ReturnType<typeof parseOwnerOrders>>();
  const [error, setError] = useState<AuthError>();
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (cursor?: string) => {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    setError(undefined);
    const params = new URLSearchParams(query);
    if (cursor) params.set("cursor", cursor);
    try {
      const result = await ownerRequest("owner.orders.list", ownerOrdersPath + "?" + params, parseOwnerOrders, controller.signal);
      if (controller.signal.aborted) return;
      setPage((previous) => {
        if (!previous || !cursor) return result;
        const ids = new Set(previous.orders.map((order) => order.id));
        return { orders: [...previous.orders, ...result.orders.filter((order) => !ids.has(order.id))],
          nextCursor: result.nextCursor === cursor ? null : result.nextCursor };
      });
    } catch (reason) {
      if (controller.signal.aborted) return;
      const failure = ownerFeedback(reason, "We couldn’t load the orders.");
      if (failure.status === 401 || failure.status === 403) {
        setPage(undefined);
        void reload();
      }
      setError(failure);
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setBusy(false);
      }
    }
  }, [query, reload]);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => { if (!controller.signal.aborted) void load(); });
    return () => {
      controller.abort();
      task.current?.abort();
      task.current = null;
    };
  }, [load]);

  if (error?.status === 403) return <AccessDenied />;
  return <section className="customer-surface owner-order-results" aria-label="Orders matching filters">
    {!page && !error && <LoadingRows label="Loading orders" />}
    <ApiFeedback error={error} next="/admin/orders"
      retry={error && error.status !== 401 && error.status !== 403 ? () => { void load(page?.nextCursor ?? undefined); } : undefined} />
    {page && (page.orders.length ? <ul className="owner-queue">
      {page.orders.map((order) => <li key={order.id}>
        <div><Link className="order-link" href={ownerOrderHref(order.id)}>Order {order.id}</Link>
          <p className="field-help">{[order.customerName, order.city, orderDate.format(new Date(order.createdAt))].filter(Boolean).join(" · ")}</p></div>
        <div className="owner-order-states">
          <span className="order-status" data-status={order.status}>{orderStatusLabel[order.status]}</span>
          <span className="order-status" data-fulfillment={order.fulfillment?.status ?? "unfulfilled"}>{fulfillmentLabel[order.fulfillment?.status ?? "unfulfilled"]}</span>
          <strong>{formatPaise(order.totalPaise)}</strong>
        </div>
      </li>)}
    </ul> : <p>No orders match these filters.</p>)}
    {page?.nextCursor && !error && <div><Button variant="outline" disabled={busy}
      onClick={() => { void load(page.nextCursor ?? undefined); }}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    {page && <p className="sr-only" role="status">{busy ? "Loading more orders" : `${page.orders.length} orders shown`}</p>}
  </section>;
}
