"use client";

import Link from "next/link";
import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { useOwnerList } from "@/features/owner/use-owner-action";
import { workshopDate } from "@/features/owner/owner-format";
import { formatPaise } from "@/lib/api/customer";
import { ownerInvoicePdfHref, ownerInvoicesPath, ownerPackingSlipHref, ownerSourceHref, parseOwnerInvoices } from "@/lib/api/owner-invoices";

/** Issued GST invoices, newest first, with the PDF and the packing slip for each. */
export function WorkshopInvoices() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const params = new URLSearchParams();
  if (from) params.set("from", new Date(from + "T00:00:00+05:30").toISOString());
  if (to) params.set("to", new Date(to + "T23:59:59+05:30").toISOString());
  const { items, nextCursor, error, busy, loadMore, retry } = useOwnerList("owner.invoices.list", ownerInvoicesPath, params.toString(), parseOwnerInvoices);
  if (error?.status === 403) return <AccessDenied />;
  return <>
    <div className="owner-filters customer-surface">
      <label>Issued from<input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.currentTarget.value)} /></label>
      <label>Issued to<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.currentTarget.value)} /></label>
    </div>
    <section className="customer-surface owner-order-results" aria-label="Issued invoices">
      {!items && !error && <LoadingRows label="Loading invoices" />}
      <ApiFeedback error={error} next="/admin/invoices" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">{items.map((invoice) => <li key={invoice.id}>
        <div>
          <p><strong>{invoice.number}</strong></p>
          <p className="field-help">{[invoice.buyerName, workshopDate(invoice.issuedAt), invoice.sourceType === "order" ? "Order" : "Custom order"].filter(Boolean).join(" · ")}</p>
          <p className="field-help">Tax {formatPaise(invoice.totals.cgstPaise + invoice.totals.sgstPaise + invoice.totals.igstPaise)} · Discount {formatPaise(invoice.totals.discountPaise)}</p>
        </div>
        <div className="owner-order-states">
          <strong>{formatPaise(invoice.totals.totalPaise)}</strong>
          <a className="order-link" href={ownerInvoicePdfHref(invoice)} target="_blank" rel="noopener">Invoice PDF<span className="sr-only"> for {invoice.number} (opens in a new tab)</span></a>
          <a className="order-link" href={ownerPackingSlipHref(invoice)} target="_blank" rel="noopener">Packing slip<span className="sr-only"> for {invoice.number} (opens in a new tab)</span></a>
          <Link className="order-link" href={ownerSourceHref(invoice)}>Open order</Link>
        </div>
      </li>)}</ul> : <p>No invoices have been issued for these dates. An invoice is issued the first time you open one for a paid order.</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    </section>
  </>;
}
