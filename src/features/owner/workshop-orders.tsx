"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AccessDenied, useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { OrderAmounts, orderStatusLabel } from "@/features/checkout/order-payment";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { AuthError } from "@/lib/api/client";
import { formatPaise, orderStatuses } from "@/lib/api/customer";
import { fulfillmentStatuses, type FulfillmentStatus } from "@/lib/api/orders";
import {
  hasOwnerConflict, ownerFeedback, ownerOrderHref, ownerOrdersPath, ownerRequest, parseOwnerOrder, parseOwnerOrders,
  type OwnerOrderDetail,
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

type Draft = { status?: FulfillmentStatus; carrier?: string; trackingNumber?: string };

export function WorkshopOrderDetail({ id }: { id: string }) {
  const { reload } = useSession();
  const task = useRef<AbortController | null>(null);
  const [order, setOrder] = useState<OwnerOrderDetail>();
  const [draft, setDraft] = useState<Draft>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthError>();
  const [notice, setNotice] = useState("");
  const [review, setReview] = useState<"refresh" | "confirm">();
  const path = ownerOrdersPath + "/" + id;
  const next = ownerOrderHref(id);

  const read = useCallback((signal: AbortSignal) => ownerRequest("owner.orders.detail", path, (value) => {
    const data = parseOwnerOrder(value);
    if (data.id.toLowerCase() !== id.toLowerCase()) throw new Error("Mismatched order");
    return data;
  }, signal), [id, path]);

  const refresh = useCallback(async (forReview = false, keepFeedback = false) => {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    if (!keepFeedback) setError(undefined);
    try {
      const data = await read(controller.signal);
      if (controller.signal.aborted) return;
      setOrder(data);
      if (forReview) setReview("confirm");
    } catch (reason) {
      if (controller.signal.aborted) return;
      const failure = ownerFeedback(reason, "We couldn’t load the current order.");
      if (failure.status === 401 || failure.status === 403) void reload();
      if ([401, 403, 404].includes(failure.status)) setOrder(undefined);
      setError(failure);
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setBusy(false);
      }
    }
  }, [read, reload]);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => { if (!controller.signal.aborted) void refresh(); });
    return () => {
      controller.abort();
      task.current?.abort();
      task.current = null;
    };
  }, [refresh]);

  const current = order?.fulfillment?.status ?? "unfulfilled";
  const following = fulfillmentStatuses[fulfillmentStatuses.indexOf(current) + 1];
  const status = draft.status === following && following ? following : current;
  const hasChanges = status !== current || draft.carrier !== undefined || draft.trackingNumber !== undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (task.current || review || !hasChanges || order?.status !== "paid") return;
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    setError(undefined);
    setNotice("");
    const payload = {
      status, expectedUpdatedAt: order.fulfillment?.updatedAt ?? null,
      ...(draft.carrier !== undefined && { carrier: draft.carrier.trim() || null }),
      ...(draft.trackingNumber !== undefined && { trackingNumber: draft.trackingNumber.trim() || null }),
    };
    let refreshConflict = false;
    let refreshStatus = false;
    try {
      const saved = await ownerRequest("owner.fulfillment", path + "/fulfillment", (value) => {
        const data = parseOwnerOrder(value);
        if (data.id.toLowerCase() !== id.toLowerCase()) throw new Error("Mismatched order");
        return data;
      }, controller.signal, payload);
      if (controller.signal.aborted) return;
      setOrder(saved);
      setDraft({});
      setNotice("Fulfillment was updated.");
    } catch (reason) {
      if (controller.signal.aborted) return;
      refreshConflict = hasOwnerConflict(reason, "fulfillment_changed");
      if (refreshConflict) {
        setReview("refresh");
        setNotice("Fulfillment changed since you opened this order. Review the current status and tracking before saving again.");
      } else {
        const unpaid = hasOwnerConflict(reason, "order_not_paid");
        const invalidTransition = hasOwnerConflict(reason, "invalid_fulfillment_transition");
        refreshStatus = unpaid || invalidTransition;
        const failure = ownerFeedback(reason, unpaid ? "Only paid orders can be updated."
          : invalidTransition ? "That fulfillment step isn’t available from the current status."
          : "We couldn’t save fulfillment. Your changes are still here.");
        if (failure.status === 401 || failure.status === 403) void reload();
        if ([401, 403, 404].includes(failure.status)) setOrder(undefined);
        setError(failure);
      }
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setBusy(false);
      }
    }
    if (refreshConflict && !controller.signal.aborted) void refresh(true);
    else if (refreshStatus && !controller.signal.aborted) void refresh(false, true);
  }

  if (!order) {
    if (error?.status === 404) return <StatePanel title="Order not found" description="This order isn’t available." />;
    if (error?.status === 403) return <AccessDenied />;
    if (error) return <ApiFeedback error={error} next={next}
      retry={error.status !== 401 && error.status !== 403 ? () => { void refresh(); } : undefined} />;
    return <LoadingRows label="Loading order details" count={1} variant="address" />;
  }
  const address = order.shippingAddress;
  return <div className="checkout-grid">
    <section className="shopping-summary checkout-panel">
      <h2>Dispatch and fulfillment</h2>
      <p className="order-status" data-status={order.status}>{orderStatusLabel[order.status]}</p>
      <h3>Saved dispatch address</h3>
      {address && Object.values(address).some(Boolean) ? <address>
        {[address.fullName, address.line1, address.line2, address.landmark, address.locality,
          [address.city, address.state, address.pincode].filter(Boolean).join(", "), address.country, address.phone]
          .filter(Boolean).map((line, index) => <div key={index}>{line}</div>)}
      </address> : <p className="field-help">No dispatch address was saved with this order.</p>}
      <dl className="cart-summary-details owner-fulfillment-current">
        <div><dt>Current status</dt><dd>{fulfillmentLabel[current]}</dd></div>
        <div><dt>Courier</dt><dd>{order.fulfillment?.carrier || "Not recorded"}</dd></div>
        <div><dt>Tracking number</dt><dd>{order.fulfillment?.trackingNumber || "Not recorded"}</dd></div>
      </dl>
      <p role="status">{notice}</p>
      <ApiFeedback error={error} next={next} />
      {review === "refresh" && error && <div><Button variant="outline" disabled={busy} onClick={() => { void refresh(true); }}>Refresh current fulfillment</Button></div>}
      {review === "confirm" && <div><Button variant="outline" onClick={() => setReview(undefined)}>I reviewed the changes</Button></div>}
      {order.status === "paid" ? <form className="customer-form owner-edit-form" onSubmit={(event) => { void submit(event); }}>
        <fieldset disabled={busy || Boolean(review)}>
          <label>Fulfillment action<NativeSelect value={status} onChange={(event) => {
            const target = fulfillmentStatuses.find((entry) => entry === event.target.value);
            setDraft((previous) => ({ ...previous, status: target }));
          }}>
            <option value={current}>Keep {fulfillmentLabel[current].toLowerCase()} · edit tracking</option>
            {following && <option value={following}>Mark {fulfillmentLabel[following].toLowerCase()}</option>}
          </NativeSelect></label>
          <label>Courier<input value={draft.carrier ?? order.fulfillment?.carrier ?? ""}
            onChange={(event) => {
              const carrier = event.currentTarget.value;
              setDraft((previous) => ({ ...previous, carrier }));
            }} /></label>
          <label>Tracking number<input value={draft.trackingNumber ?? order.fulfillment?.trackingNumber ?? ""}
            onChange={(event) => {
              const trackingNumber = event.currentTarget.value;
              setDraft((previous) => ({ ...previous, trackingNumber }));
            }} /></label>
          <p className="field-help">Leave untouched fields as they are. Clear a field to remove its saved value.</p>
          <div><Button type="submit" disabled={busy || !hasChanges}>
            {busy ? "Saving…" : "Save fulfillment"}
          </Button></div>
        </fieldset>
      </form> : <p className="field-help">Fulfillment is available only after payment is confirmed.</p>}
    </section>
    <section className="shopping-summary checkout-panel">
      <h2>Order summary</h2><p className="field-help">Order {order.id}</p><OrderAmounts order={order} />
    </section>
  </div>;
}
