"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { EnquiryPhotos } from "@/features/custom-orders/enquiry-photos";
import { workshopDateTime } from "@/features/owner/owner-format";
import { formatPaise } from "@/lib/api/customer";
import { hasOwnerConflict } from "@/lib/api/owner";
import {
  kindLabel, ownerAfterSalesHref, ownerAfterSalesPath, parseOwnerAfterSales, reasonLabel, refundMethodLabel, requestStatusLabel, type OwnerAfterSales,
} from "@/lib/api/owner-after-sales";

type Resource = ReturnType<typeof useCustomerResource<OwnerAfterSales>>;
const conflictMessages: Record<string, string> = {
  invalid_transition: "That step isn’t available from the request’s current status. It has been reloaded.",
  order_shipped: "This order has already shipped, so a cancellation can’t be approved. Reject it or treat it as a return.",
  not_restockable: "These items can’t be put back on the shelf.",
};

/** One request: the customer’s reason and photos, then approve or reject, mark received and complete. */
export function WorkshopAfterSalesDetail({ id }: { id: string }) {
  const path = ownerAfterSalesPath + "/" + id;
  const resource = useCustomerResource("owner.after_sales.detail", path, parseOwnerAfterSales);
  const [message, setMessage] = useState("");
  const request = resource.data;
  if (resource.error?.status === 403) return <AccessDenied />;
  if (resource.error?.status === 404) return <StatePanel title="Request not found" description="Return to the list of requests." />;
  const conflict = Object.keys(conflictMessages).find((code) => resource.writeError && hasOwnerConflict(resource.writeError, code));
  return <div className="workshop-after-sales">
    {resource.loading && <LoadingRows label="Loading request" count={3} />}
    <ApiFeedback error={resource.error} next={ownerAfterSalesHref(id)} retry={resource.error && resource.error.status !== 401 ? resource.retry : undefined} />
    {conflict ? <Alert variant="warning" role="alert"><p>{conflictMessages[conflict]}</p>
      <div className="storefront-actions"><Button variant="outline" onClick={resource.refresh}>Reload request</Button></div></Alert>
      : <ApiFeedback error={resource.writeError} next={ownerAfterSalesHref(id)} focus />}
    <ActionConfirmation message={message} />
    {request && <>
      <section className="customer-surface" aria-labelledby="as-title">
        <h2 id="as-title">{kindLabel[request.kind]}</h2>
        <p><span className="order-status" data-status={request.status}>{requestStatusLabel[request.status]}</span></p>
        <dl className="cart-summary-details">
          <div><dt>Reason</dt><dd>{reasonLabel[request.reason]}</dd></div>
          {request.details && <div><dt>Customer’s details</dt><dd>{request.details}</dd></div>}
          <div><dt>Items</dt><dd>{request.items.map((item) => `${item.name} ×${item.quantity}`).join(", ")}</dd></div>
          <div><dt>Requested</dt><dd>{workshopDateTime(request.createdAt)}</dd></div>
          {request.resolutionNote && <div><dt>Your note</dt><dd>{request.resolutionNote}</dd></div>}
          {request.restocked && <div><dt>Stock</dt><dd>Returned to the shelf</dd></div>}
        </dl>
        <p><Link className="order-link" href={"/admin/orders/" + request.orderId}>Open the order</Link></p>
        {request.photoIds.length > 0 && <EnquiryPhotos label="Customer photos" photos={request.photoIds.map((photo) => ({ id: photo, src: `${path}/photos/${photo}` }))} />}
        <ol className="delivery-progress" aria-label="Request timeline">{request.timeline.map((step) => <li key={step.status + step.at} data-complete="true">
          <span>{requestStatusLabel[step.status]}</span> <span className="field-help">{workshopDateTime(step.at)}</span></li>)}</ol>
      </section>
      <Actions request={request} resource={resource} path={path} onDone={setMessage} />
      <section className="customer-surface" aria-labelledby="as-refunds-title">
        <h2 id="as-refunds-title">Refunds for this request</h2>
        {request.refunds.length ? <ul className="customer-list">{request.refunds.map((refund) => <li className="customer-item" key={refund.id}>
          <p><strong>{formatPaise(refund.amountPaise)}</strong> · {refundMethodLabel[refund.method]} · {refund.status}</p>
          {refund.reference && <p className="field-help">Reference {refund.reference}</p>}
        </li>)}</ul> : <p className="field-help">No refund recorded yet.</p>}
        <p><Link className="order-link" href="/admin/refunds">Record or update refunds</Link></p>
      </section>
    </>}
  </div>;
}

function Actions({ request, resource, path, onDone }: { request: OwnerAfterSales; resource: Resource; path: string; onDone: (message: string) => void }) {
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(false);
  const canRestock = request.kind === "return" || request.kind === "exchange";
  async function act(operation: string, step: string, body: object, done: string) {
    if (await resource.write("owner.after_sales." + operation, path + "/" + step, "POST", body)) { setNote(""); onDone(done); }
  }
  if (request.status === "rejected" || request.status === "withdrawn" || request.status === "completed") return null;
  const submit = (event: FormEvent) => event.preventDefault();
  return <section className="customer-surface" aria-labelledby="as-actions-title">
    <h2 id="as-actions-title">Next step</h2>
    <form className="customer-form" onSubmit={submit} aria-busy={resource.pending}>
      {request.status === "requested" && <>
        <p className="field-help">{request.kind === "cancellation" ? "Approving a cancellation voids the order, returns its stock and records a pending refund." : "Approve to let the customer send the goods back, or reject with a reason."}</p>
        <Field><FieldLabel htmlFor="as-note">Note for the customer <span className="field-optional">Required to reject</span></FieldLabel>
          <textarea id="as-note" rows={3} maxLength={1000} value={note} readOnly={resource.pending} onChange={(event) => setNote(event.currentTarget.value)} /></Field>
        <div className="storefront-actions">
          <Button type="button" disabled={resource.pending} onClick={() => { void act("decision", "decision", { decision: "approve", ...(note.trim() ? { note: note.trim() } : {}) }, "Request approved."); }}>Approve</Button>
          <Button type="button" variant="destructive" disabled={resource.pending || !note.trim()} onClick={() => { void act("decision", "decision", { decision: "reject", note: note.trim() }, "Request rejected."); }}>Reject</Button>
        </div>
      </>}
      {request.status === "approved" && request.kind !== "cancellation" && <>
        <p className="field-help">When the goods arrive, mark them received.</p>
        {canRestock && <label className="check-row"><input type="checkbox" checked={restock} disabled={resource.pending} onChange={(event) => setRestock(event.currentTarget.checked)} />
          <span>Put the items back on the shelf</span></label>}
        <div className="storefront-actions"><Button type="button" disabled={resource.pending} onClick={() => { void act("receive", "receive", { restock: canRestock && restock }, "Marked as received."); }}>Mark received</Button></div>
      </>}
      {request.status === "received" && <>
        <Field><FieldLabel htmlFor="as-complete-note">Closing note <span className="field-optional">Optional</span></FieldLabel>
          <textarea id="as-complete-note" rows={3} maxLength={1000} value={note} readOnly={resource.pending} onChange={(event) => setNote(event.currentTarget.value)} /></Field>
        <div className="storefront-actions"><Button type="button" disabled={resource.pending} onClick={() => { void act("complete", "complete", note.trim() ? { note: note.trim() } : {}, "Request completed."); }}>Complete request</Button></div>
      </>}
    </form>
  </section>;
}
