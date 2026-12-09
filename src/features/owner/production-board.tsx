"use client";

import Link from "next/link";
import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useOwnerList } from "@/features/owner/use-owner-action";
import { formatPaise } from "@/lib/api/customer";
import {
  ownerCustomOrderHref, ownerCustomOrdersPath, parseOwnerCustomOrders, paymentLabel, productionLabel, productionStatuses,
  type OwnerCustomOrderSummary, type ProductionStatus,
} from "@/lib/api/owner-custom-orders";

const columns: ProductionStatus[] = productionStatuses.filter((status) => status !== "canceled");

/** Custom orders as a board: one column per production step, newest first in each. Canceled orders sit below. */
export function ProductionBoard() {
  const [balance, setBalance] = useState("");
  const [search, setSearch] = useState("");
  const params = new URLSearchParams({ limit: "100" });
  if (balance) params.set("balanceDue", balance);
  if (search.trim()) params.set("q", search.trim());
  const { items, nextCursor, error, busy, loadMore, retry } = useOwnerList("owner.custom_orders.list", ownerCustomOrdersPath, params.toString(), parseOwnerCustomOrders);
  if (error?.status === 403) return <AccessDenied />;
  const byStatus = (status: ProductionStatus) => (items ?? []).filter((order) => order.status === status);
  return <>
    <div className="owner-filters customer-surface">
      <label>Balance<NativeSelect value={balance} onChange={(event) => setBalance(event.target.value)}>
        <option value="">Any balance</option>
        <option value="true">Balance due</option>
        <option value="false">Balance settled</option>
      </NativeSelect></label>
      <label>Search customer, bike or part
        <input type="search" value={search} maxLength={100} onChange={(event) => setSearch(event.currentTarget.value)} /></label>
    </div>
    {!items && !error && <LoadingRows label="Loading custom orders" />}
    <ApiFeedback error={error} next="/admin/custom-orders" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
    {items && <div className="production-board" role="list" aria-label="Production board">
      {columns.map((status) => <BoardColumn key={status} status={status} orders={byStatus(status)} />)}
    </div>}
    {items && byStatus("canceled").length > 0 && <details className="customer-surface">
      <summary>Canceled ({byStatus("canceled").length})</summary>
      <ul className="owner-queue">{byStatus("canceled").map((order) => <li key={order.id}>
        <Link className="order-link" href={ownerCustomOrderHref(order.id)}>{order.part}</Link>
        <span className="field-help">{order.customerName ?? "Customer"} · {order.bike.modelName}</span>
      </li>)}</ul>
    </details>}
    {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    {items && <p className="sr-only" role="status">{items.length} custom orders shown</p>}
  </>;
}

function BoardColumn({ status, orders }: { status: ProductionStatus; orders: OwnerCustomOrderSummary[] }) {
  return <section className="production-column" role="listitem" aria-label={`${productionLabel[status]}, ${orders.length} orders`}>
    <h2>{productionLabel[status]} <span className="field-help">{orders.length}</span></h2>
    {orders.length === 0 ? <p className="field-help">None</p> : <ul>
      {orders.map((order) => <li key={order.id} className="production-card">
        <Link className="order-link" href={ownerCustomOrderHref(order.id)}>{order.part}</Link>
        <p className="field-help">{order.customerName ?? "Customer"} · {order.bike.modelName} {order.bike.year}</p>
        <p><strong>{formatPaise(order.pricePaise)}</strong>{order.balanceDuePaise > 0 && <span className="field-help"> · {formatPaise(order.balanceDuePaise)} due</span>}</p>
        <p className="field-help">Advance {paymentLabel[order.advance.status].toLowerCase()} · Balance {paymentLabel[order.balance.status].toLowerCase()}</p>
        {order.reconciliationRequired && <p className="form-error" role="note">Payment needs reconciling</p>}
      </li>)}
    </ul>}
  </section>;
}
