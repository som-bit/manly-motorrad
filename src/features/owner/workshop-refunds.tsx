"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { rupeesToPaise } from "@/features/owner/quote-builder";
import { useOwnerAction, useOwnerList } from "@/features/owner/use-owner-action";
import { workshopDate } from "@/features/owner/owner-format";
import { formatPaise } from "@/lib/api/customer";
import {
  ownerAfterSalesHref, ownerRefundsPath, parseOwnerRefund, parseOwnerRefunds, refundMethodLabel, refundMethods, refundStatuses,
  type OwnerRefund,
} from "@/lib/api/owner-after-sales";
import { ownerSourceHref } from "@/lib/api/owner-invoices";
import { isOrderId } from "@/lib/storefront-validation";

/** Refunds: record one paid outside the API, and settle pending ones as processed or failed. */
export function WorkshopRefunds() {
  const [status, setStatus] = useState("");
  const { items, nextCursor, error, busy, loadMore, retry, setItems } = useOwnerList("owner.refunds.list", ownerRefundsPath, status ? "status=" + status : "", parseOwnerRefunds);
  const [message, setMessage] = useState("");
  if (error?.status === 403) return <AccessDenied />;
  const replace = (refund: OwnerRefund) => setItems((rows) => rows?.map((row) => (row.id === refund.id ? refund : row)));
  return <>
    <RecordRefund onRecorded={(refund) => { setItems((rows) => [refund, ...(rows ?? [])]); setMessage("Refund recorded."); }} />
    <ActionConfirmation message={message} />
    <div className="owner-filters customer-surface">
      <label>Status<NativeSelect value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All refunds</option>
        {refundStatuses.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </NativeSelect></label>
    </div>
    <section className="customer-surface owner-order-results" aria-label="Refunds">
      {!items && !error && <LoadingRows label="Loading refunds" />}
      <ApiFeedback error={error} next="/admin/refunds" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">{items.map((refund) => <RefundRow key={refund.id} refund={refund} onChanged={(next, done) => { replace(next); setMessage(done); }} />)}</ul>
        : <p>No refunds match this filter.</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    </section>
  </>;
}

function RefundRow({ refund, onChanged }: { refund: OwnerRefund; onChanged: (refund: OwnerRefund, message: string) => void }) {
  const action = useOwnerAction("We couldn’t update that refund. Try again.");
  const [reference, setReference] = useState(refund.reference ?? "");
  async function update(body: object, done: string) {
    const next = await action.run("owner.refunds.update", ownerRefundsPath + "/" + refund.id, "PATCH", body, parseOwnerRefund);
    if (next) onChanged(next, done);
  }
  return <li>
    <div>
      <p><strong>{formatPaise(refund.amountPaise)}</strong> · {refundMethodLabel[refund.method]} · <span className="order-status" data-status={refund.status}>{refund.status}</span></p>
      <p className="field-help">{workshopDate(refund.createdAt)} · <Link className="order-link" href={ownerSourceHref(refund)}>{refund.sourceType === "order" ? "Order" : "Custom order"}</Link>
        {refund.requestId && <> · <Link className="order-link" href={ownerAfterSalesHref(refund.requestId)}>Request</Link></>}</p>
      {refund.note && <p className="field-help">{refund.note}</p>}
      <ApiFeedback error={action.error} />
    </div>
    <div className="owner-order-states">
      <label className="field-help">Reference<input value={reference} maxLength={100} disabled={action.busy} onChange={(event) => setReference(event.currentTarget.value)} /></label>
      <Button variant="outline" disabled={action.busy || reference === (refund.reference ?? "")} onClick={() => { void update({ reference: reference.trim() || null }, "Reference saved."); }}>Save reference</Button>
      {refund.status === "pending" && <>
        <Button disabled={action.busy} onClick={() => { void update({ status: "processed", ...(reference.trim() ? { reference: reference.trim() } : {}) }, "Refund marked processed."); }}>Mark processed</Button>
        <Button variant="destructive" disabled={action.busy} onClick={() => { void update({ status: "failed" }, "Refund marked failed. It no longer counts against the amount paid."); }}>Mark failed</Button>
      </>}
    </div>
  </li>;
}

function RecordRefund({ onRecorded }: { onRecorded: (refund: OwnerRefund) => void }) {
  const action = useOwnerAction("We couldn’t record that refund. Check the details.");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sourceType: "order", sourceId: "", requestId: "", amount: "", method: "razorpay", status: "processed", reference: "", note: "" });
  const [problem, setProblem] = useState("");
  const set = (name: keyof typeof form, value: string) => setForm((current) => ({ ...current, [name]: value }));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPaise = rupeesToPaise(form.amount);
    if (!isOrderId(form.sourceId.trim())) { setProblem("Paste the 24-character order id."); return; }
    if (form.requestId.trim() && !isOrderId(form.requestId.trim())) { setProblem("The request id must be 24 characters."); return; }
    if (!amountPaise) { setProblem("Enter the amount in rupees."); return; }
    setProblem("");
    const refund = await action.run("owner.refunds.create", ownerRefundsPath, "POST", {
      sourceType: form.sourceType, sourceId: form.sourceId.trim(), amountPaise, method: form.method, status: form.status,
      ...(form.requestId.trim() && form.sourceType === "order" ? { requestId: form.requestId.trim() } : {}),
      ...(form.reference.trim() ? { reference: form.reference.trim() } : {}), ...(form.note.trim() ? { note: form.note.trim() } : {}),
    }, parseOwnerRefund);
    if (refund) { onRecorded(refund); setOpen(false); setForm({ ...form, sourceId: "", requestId: "", amount: "", reference: "", note: "" }); }
  }
  if (!open) return <div className="storefront-actions"><Button onClick={() => setOpen(true)}>Record a refund</Button></div>;
  return <form className="customer-surface customer-form" onSubmit={(event) => { void submit(event); }} aria-busy={action.busy} noValidate>
    <h2>Record a refund</h2>
    <p className="field-help">For money you have returned outside this site, for example from the Razorpay dashboard. It can’t exceed what the customer paid.</p>
    {problem && <p className="form-error" role="alert">{problem}</p>}
    <ApiFeedback error={action.error} focus />
    <div className="owner-filters">
      <Field><FieldLabel htmlFor="rf-type">Refund for</FieldLabel>
        <NativeSelect id="rf-type" value={form.sourceType} onChange={(event) => set("sourceType", event.target.value)}>
          <option value="order">An order</option><option value="custom_order">A custom order</option></NativeSelect></Field>
      <Field><FieldLabel htmlFor="rf-source">Order id</FieldLabel>
        <input id="rf-source" value={form.sourceId} maxLength={24} autoComplete="off" onChange={(event) => set("sourceId", event.currentTarget.value)} /></Field>
      {form.sourceType === "order" && <Field><FieldLabel htmlFor="rf-request">Request id <span className="field-optional">Optional</span></FieldLabel>
        <input id="rf-request" value={form.requestId} maxLength={24} autoComplete="off" onChange={(event) => set("requestId", event.currentTarget.value)} /></Field>}
      <Field><FieldLabel htmlFor="rf-amount">Amount (₹)</FieldLabel>
        <input id="rf-amount" inputMode="decimal" value={form.amount} onChange={(event) => set("amount", event.currentTarget.value)} /></Field>
      <Field><FieldLabel htmlFor="rf-method">Paid by</FieldLabel>
        <NativeSelect id="rf-method" value={form.method} onChange={(event) => set("method", event.target.value)}>
          {refundMethods.map((value) => <option key={value} value={value}>{refundMethodLabel[value]}</option>)}</NativeSelect></Field>
      <Field><FieldLabel htmlFor="rf-status">State</FieldLabel>
        <NativeSelect id="rf-status" value={form.status} onChange={(event) => set("status", event.target.value)}>
          <option value="processed">Already paid back</option><option value="pending">Still to pay</option></NativeSelect></Field>
      <Field><FieldLabel htmlFor="rf-reference">Reference <span className="field-optional">Optional</span></FieldLabel>
        <input id="rf-reference" value={form.reference} maxLength={100} onChange={(event) => set("reference", event.currentTarget.value)} /></Field>
    </div>
    <Field><FieldLabel htmlFor="rf-note">Note <span className="field-optional">Optional</span></FieldLabel>
      <textarea id="rf-note" rows={2} maxLength={1000} value={form.note} onChange={(event) => set("note", event.currentTarget.value)} /></Field>
    <div className="storefront-actions">
      <Button type="submit" disabled={action.busy}>{action.busy ? "Recording…" : "Record refund"}</Button>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </div>
  </form>;
}
