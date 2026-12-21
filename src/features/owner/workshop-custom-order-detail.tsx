"use client";

import { useState, type FormEvent } from "react";
import { AccessDenied } from "@/components/auth-session";
import { WorkshopDocuments } from "@/features/owner/workshop-documents";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { workshopDateTime } from "@/features/owner/owner-format";
import { finishLabel } from "@/lib/api/enquiries";
import { formatPaise } from "@/lib/api/customer";
import {
  nextProductionStatus, ownerCustomOrderHref, ownerCustomOrdersPath, parseOwnerCustomOrder, paymentLabel, productionLabel,
  type OwnerCustomOrder,
} from "@/lib/api/owner-custom-orders";
import { ownerEnquiryHref } from "@/lib/api/owner-enquiries";
import { hasOwnerConflict } from "@/lib/api/owner";
import Link from "next/link";

type Resource = ReturnType<typeof useCustomerResource<OwnerCustomOrder>>;

/** Why the next production step is blocked, or null when it can be taken. */
export function productionGate(order: OwnerCustomOrder): string | null {
  const next = nextProductionStatus(order.status);
  if (order.status === "canceled") return "This order was canceled.";
  if (order.status === "awaiting_advance") return "Waiting for the customer to pay the advance. Production starts after that.";
  if (!next) return "Delivered. Nothing further to do.";
  if (next === "in_production" && order.advance.status !== "paid" && order.advance.status !== "not_required") return "The advance is not paid yet.";
  if (next === "shipped" && order.balance.status !== "paid" && order.balance.status !== "not_required") {
    return `The balance of ${formatPaise(order.balanceDuePaise)} must be paid before dispatch.`;
  }
  return null;
}

const conflictMessages: Record<string, string> = {
  order_canceled: "This order was canceled, so it can’t move on.",
  advance_unpaid: "The advance is not paid yet.",
  balance_unpaid: "The balance must be paid before dispatch.",
  invalid_status_transition: "That step isn’t allowed from the current status.",
  custom_order_changed: "This order changed while you were editing. It has been reloaded.",
  payment_in_progress: "A payment is in progress. Try again once it settles.",
  order_not_cancelable: "This order has shipped and can’t be canceled.",
};

/** One custom order: production step (advance and balance gates, carrier and tracking on dispatch), payments, notes, cancel. */
export function WorkshopCustomOrderDetail({ id }: { id: string }) {
  const path = ownerCustomOrdersPath + "/" + id;
  const resource = useCustomerResource("owner.custom_orders.detail", path, parseOwnerCustomOrder);
  const [message, setMessage] = useState("");
  const order = resource.data;
  if (resource.error?.status === 403) return <AccessDenied />;
  if (resource.error?.status === 404) return <StatePanel title="Custom order not found" description="Return to the production board." />;
  const conflict = Object.keys(conflictMessages).find((code) => resource.writeError && hasOwnerConflict(resource.writeError, code));
  return <div className="workshop-custom-order">
    {resource.loading && <LoadingRows label="Loading custom order" count={3} />}
    <ApiFeedback error={resource.error} next={ownerCustomOrderHref(id)} retry={resource.error && resource.error.status !== 401 ? resource.retry : undefined} />
    {conflict ? <Alert variant="warning" role="alert"><p>{conflictMessages[conflict]}</p>
      <div className="storefront-actions"><Button variant="outline" onClick={resource.refresh}>Reload order</Button></div></Alert>
      : <ApiFeedback error={resource.writeError} next={ownerCustomOrderHref(id)} focus />}
    <ActionConfirmation message={message} />
    {order && <>
      {order.reconciliationRequired && <Alert variant="warning" role="note">A payment on this order needs reconciling with Razorpay before you continue.</Alert>}
      <Summary order={order} />
      <Production order={order} resource={resource} path={path} onDone={setMessage} />
      <Notes order={order} resource={resource} path={path} onDone={setMessage} />
      {order.status !== "shipped" && order.status !== "delivered" && order.status !== "canceled" && <Cancel resource={resource} path={path} onDone={setMessage} />}
    </>}
  </div>;
}

function Summary({ order }: { order: OwnerCustomOrder }) {
  return <section className="customer-surface" aria-labelledby="custom-order-title">
    <h2 id="custom-order-title">{order.part}</h2>
    <p><span className="order-status" data-status={order.status}>{productionLabel[order.status]}</span></p>
    <dl className="cart-summary-details">
      <div><dt>Motorcycle</dt><dd>{order.bike.modelName} · {order.bike.year}</dd></div>
      <div><dt>Finish</dt><dd>{finishLabel[order.finish]}{order.finishNote ? ` · ${order.finishNote}` : ""}</dd></div>
      <div><dt>Price</dt><dd>{formatPaise(order.pricePaise)}</dd></div>
      <div><dt>Advance</dt><dd>{formatPaise(order.advance.amountPaise)} · {paymentLabel[order.advance.status]}{order.advance.paidAt ? ` · ${workshopDateTime(order.advance.paidAt)}` : ""}</dd></div>
      <div><dt>Balance</dt><dd>{formatPaise(order.balance.amountPaise)} · {paymentLabel[order.balance.status]}{order.balance.paidAt ? ` · ${workshopDateTime(order.balance.paidAt)}` : ""}</dd></div>
      <div><dt>Lead time</dt><dd>{order.leadTime.minDays} to {order.leadTime.maxDays} days</dd></div>
      <div><dt>Customer</dt><dd>{[order.customer.name, order.customer.email, order.customer.phone].filter(Boolean).join(" · ") || "Not given"}</dd></div>
      <div><dt>Deliver to</dt><dd>{order.deliveryAddress.join(", ") || "No address on file"}</dd></div>
    </dl>
    <p>{order.specs}</p>
    <WorkshopDocuments sourceType="custom_order" sourceId={order.id} invoiceReady={order.status !== "canceled"
      && ["paid", "not_required"].includes(order.advance.status) && ["paid", "not_required"].includes(order.balance.status)} />
    <p><Link className="order-link" href={ownerEnquiryHref(order.enquiryId)}>Open the enquiry and quote</Link></p>
  </section>;
}

function Production({ order, resource, path, onDone }: { order: OwnerCustomOrder; resource: Resource; path: string; onDone: (message: string) => void }) {
  const next = nextProductionStatus(order.status);
  const gate = productionGate(order);
  const [carrier, setCarrier] = useState(order.shipment?.carrier ?? "");
  const [tracking, setTracking] = useState(order.shipment?.trackingNumber ?? "");
  const dispatching = next === "shipped";
  async function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!next || gate) return;
    const body = dispatching ? { status: next, carrier: carrier.trim(), trackingNumber: tracking.trim() } : { status: next };
    if (await resource.write("owner.custom_orders.status", path + "/status", "PATCH", body)) onDone(`Moved to ${productionLabel[next].toLowerCase()}.`);
  }
  return <section className="customer-surface" aria-labelledby="production-title">
    <h2 id="production-title">Production</h2>
    <ol className="delivery-progress" aria-label="Production timeline">{order.timeline.map((step) => <li key={step.status + step.at} data-complete="true">
      <span>{productionLabel[step.status]}</span> <span className="field-help">{workshopDateTime(step.at)}</span></li>)}</ol>
    {order.shipment && <dl className="cart-summary-details">
      <div><dt>Courier</dt><dd>{order.shipment.carrier}</dd></div>
      <div><dt>Tracking number</dt><dd>{order.shipment.trackingNumber}</dd></div>
      <div><dt>Shipped</dt><dd>{workshopDateTime(order.shipment.shippedAt)}</dd></div>
    </dl>}
    {order.cancellation && <Alert variant="warning" role="note">Canceled by the {order.cancellation.canceledBy}: {order.cancellation.reason}.
      {order.cancellation.refundDuePaise > 0 && ` Refund due: ${formatPaise(order.cancellation.refundDuePaise)}.`}</Alert>}
    {next && <form className="customer-form" onSubmit={(event) => { void advance(event); }} aria-busy={resource.pending}>
      {gate ? <p className="field-help" role="status">{gate}</p> : <p className="field-help">Next step: {productionLabel[next]}.</p>}
      {dispatching && !gate && <div className="owner-filters">
        <Field><FieldLabel htmlFor="co-carrier">Courier</FieldLabel>
          <input id="co-carrier" required maxLength={80} value={carrier} readOnly={resource.pending} onChange={(event) => setCarrier(event.currentTarget.value)} /></Field>
        <Field><FieldLabel htmlFor="co-tracking">Tracking number</FieldLabel>
          <input id="co-tracking" required maxLength={100} value={tracking} readOnly={resource.pending} onChange={(event) => setTracking(event.currentTarget.value)} /></Field>
      </div>}
      <div className="storefront-actions"><Button type="submit" disabled={resource.pending || Boolean(gate) || (dispatching && (!carrier.trim() || !tracking.trim()))}>
        {resource.pending ? "Saving…" : `Move to ${productionLabel[next].toLowerCase()}`}</Button></div>
    </form>}
    {!next && gate && <p className="field-help">{gate}</p>}
  </section>;
}

function Notes({ order, resource, path, onDone }: { order: OwnerCustomOrder; resource: Resource; path: string; onDone: (message: string) => void }) {
  const [text, setText] = useState("");
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (text.trim() && await resource.write("owner.custom_orders.note", path + "/notes", "POST", { text: text.trim() })) { setText(""); onDone("Note saved."); }
  }
  return <section className="customer-surface" aria-labelledby="co-notes-title">
    <h2 id="co-notes-title">Private notes</h2>
    {order.notes.length ? <ul className="customer-list">{order.notes.map((note) => <li className="customer-item" key={note.id}>
      <p>{note.text}</p><p className="field-help">{workshopDateTime(note.createdAt)}</p></li>)}</ul> : <p className="field-help">No notes yet.</p>}
    <form className="customer-form" onSubmit={(event) => { void add(event); }}>
      <Field><FieldLabel htmlFor="co-note">Add a note</FieldLabel>
        <textarea id="co-note" rows={3} maxLength={2000} value={text} readOnly={resource.pending} onChange={(event) => setText(event.currentTarget.value)} /></Field>
      <div className="storefront-actions"><Button type="submit" variant="outline" disabled={resource.pending || !text.trim()}>Save note</Button></div>
    </form>
  </section>;
}

function Cancel({ resource, path, onDone }: { resource: Resource; path: string; onDone: (message: string) => void }) {
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  async function cancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirming) { setConfirming(true); return; }
    if (await resource.write("owner.custom_orders.cancel", path + "/cancel", "POST", { reason: reason.trim() })) onDone("Order canceled. Any paid stage is now a refund to record.");
  }
  return <section className="customer-surface" aria-labelledby="co-cancel-title">
    <h2 id="co-cancel-title">Cancel this order</h2>
    <p className="field-help">Possible until it ships. Paid stages become a refund you record under After-sales.</p>
    <form className="customer-form" onSubmit={(event) => { void cancel(event); }}>
      <Field><FieldLabel htmlFor="co-cancel-reason">Reason</FieldLabel>
        <textarea id="co-cancel-reason" rows={3} maxLength={500} required value={reason} readOnly={resource.pending}
          onChange={(event) => { setReason(event.currentTarget.value); setConfirming(false); }} /></Field>
      <div className="storefront-actions">
        <Button type="submit" variant={confirming ? "destructive" : "outline"} disabled={resource.pending || !reason.trim()}>
          {resource.pending ? "Canceling…" : confirming ? "Confirm: cancel order" : "Cancel order"}</Button>
        {confirming && <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>Keep order</Button>}
      </div>
    </form>
  </section>;
}
