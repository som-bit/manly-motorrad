"use client";

import { useState, type FormEvent } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback, useCustomerResource, fieldError } from "@/components/customer-resource";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { EnquiryPhotos } from "@/features/custom-orders/enquiry-photos";
import { WorkshopQuotes } from "@/features/owner/workshop-quotes";
import { workshopDateTime } from "@/features/owner/owner-format";
import { finishLabel } from "@/lib/api/enquiries";
import {
  enquiryStatusLabel, openEnquiryStatuses, ownerEnquiriesPath, ownerEnquiryHref, parseOwnerEnquiry, type OwnerEnquiry,
} from "@/lib/api/owner-enquiries";

/** One enquiry: what the customer asked for, the quotes sent, private notes and closing it. */
export function WorkshopEnquiryDetail({ id }: { id: string }) {
  const path = ownerEnquiriesPath + "/" + id;
  const resource = useCustomerResource("owner.enquiries.detail", path, parseOwnerEnquiry);
  const [message, setMessage] = useState("");
  const enquiry = resource.data;
  if (resource.error?.status === 403) return <AccessDenied />;
  if (resource.error?.status === 404) return <StatePanel title="Enquiry not found" description="It may have been removed. Return to the inbox." />;
  return <div className="workshop-enquiry">
    {resource.loading && <LoadingRows label="Loading enquiry" count={3} />}
    <ApiFeedback error={resource.error} next={ownerEnquiryHref(id)} retry={resource.error && resource.error.status !== 401 ? resource.retry : undefined} />
    <ApiFeedback error={resource.writeError} next={ownerEnquiryHref(id)} focus />
    <ActionConfirmation message={message} />
    {enquiry && <>
      <Summary enquiry={enquiry} />
      <section className="customer-surface" aria-labelledby="enquiry-photos-title">
        <h2 id="enquiry-photos-title">Reference photos</h2>
        <EnquiryPhotos label="Customer reference photos"
          photos={enquiry.photos.map((photo) => ({ id: photo.id, src: `${path}/photos/${photo.id}` }))} />
      </section>
      <WorkshopQuotes enquiry={enquiry} resource={resource} path={path} onSent={() => setMessage("Quote sent to the customer.")} />
      <Notes enquiry={enquiry} resource={resource} path={path} onSaved={() => setMessage("Note saved.")} />
      {openEnquiryStatuses.includes(enquiry.status) && <CloseEnquiry resource={resource} path={path} onClosed={() => setMessage("Enquiry closed. The customer sees your reason.")} />}
    </>}
  </div>;
}

type Resource = ReturnType<typeof useCustomerResource<OwnerEnquiry>>;

function Summary({ enquiry }: { enquiry: OwnerEnquiry }) {
  const { customer } = enquiry;
  return <section className="customer-surface" aria-labelledby="enquiry-summary-title">
    <h2 id="enquiry-summary-title">{enquiry.part}</h2>
    <p><span className="order-status" data-status={enquiry.status}>{enquiryStatusLabel[enquiry.status]}</span></p>
    <dl className="cart-summary-details">
      <div><dt>Motorcycle</dt><dd>{enquiry.bike.modelName} · {enquiry.bike.year}</dd></div>
      <div><dt>Finish</dt><dd>{finishLabel[enquiry.finish]}{enquiry.finishNote ? ` · ${enquiry.finishNote}` : ""}</dd></div>
      <div><dt>Customer</dt><dd>{customer.name ?? "Name not given"}</dd></div>
      <div><dt>Email</dt><dd>{customer.email ? <a href={`mailto:${customer.email}`}>{customer.email}</a> : "Not given"}</dd></div>
      <div><dt>Phone</dt><dd>{customer.phone ? <a href={`tel:${customer.phone}`}>{customer.phone}</a> : "Not given"}</dd></div>
      <div><dt>Received</dt><dd>{workshopDateTime(enquiry.createdAt)}</dd></div>
      {enquiry.closedReason && <div><dt>Closed because</dt><dd>{enquiry.closedReason}</dd></div>}
    </dl>
    {enquiry.notes && <><h3>Customer’s notes</h3><p className="work-intro">{enquiry.notes}</p></>}
  </section>;
}

function Notes({ enquiry, resource, path, onSaved }: { enquiry: OwnerEnquiry; resource: Resource; path: string; onSaved: () => void }) {
  const [text, setText] = useState("");
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) return;
    if (await resource.write("owner.enquiries.note", path + "/notes", "POST", { text: text.trim() })) { setText(""); onSaved(); }
  }
  const failure = fieldError(resource.writeError, "text");
  return <section className="customer-surface" aria-labelledby="enquiry-notes-title">
    <h2 id="enquiry-notes-title">Private notes</h2>
    <p className="field-help">Only you see these. The customer never does.</p>
    {enquiry.ownerNotes.length ? <ul className="customer-list">{enquiry.ownerNotes.map((note) => <li className="customer-item" key={note.id}>
      <p>{note.text}</p><p className="field-help">{workshopDateTime(note.createdAt)}</p>
    </li>)}</ul> : <p className="field-help">No notes yet.</p>}
    <form className="customer-form" onSubmit={(event) => { void add(event); }}>
      <Field>
        <FieldLabel htmlFor="enquiry-note">Add a note</FieldLabel>
        <textarea id="enquiry-note" rows={3} maxLength={2000} value={text} readOnly={resource.pending}
          aria-invalid={Boolean(failure)} onChange={(event) => setText(event.currentTarget.value)} />
        {failure && <FieldMessage>{failure}</FieldMessage>}
      </Field>
      <div className="storefront-actions"><Button type="submit" variant="outline" disabled={resource.pending || !text.trim()}>
        {resource.pending && resource.writeTarget?.endsWith("/notes") ? "Saving…" : "Save note"}</Button></div>
    </form>
  </section>;
}

function CloseEnquiry({ resource, path, onClosed }: { resource: Resource; path: string; onClosed: () => void }) {
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  async function close(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirming) { setConfirming(true); return; }
    if (await resource.write("owner.enquiries.close", path + "/close", "POST", { reason: reason.trim() })) onClosed();
  }
  return <section className="customer-surface" aria-labelledby="enquiry-close-title">
    <h2 id="enquiry-close-title">Close this enquiry</h2>
    <p className="field-help">Use this when you can’t build the part. A live quote is canceled and the customer sees your reason.</p>
    <form className="customer-form" onSubmit={(event) => { void close(event); }}>
      <Field>
        <FieldLabel htmlFor="close-reason">Reason for the customer</FieldLabel>
        <textarea id="close-reason" rows={3} maxLength={500} required value={reason} readOnly={resource.pending}
          onChange={(event) => { setReason(event.currentTarget.value); setConfirming(false); }} />
      </Field>
      <div className="storefront-actions">
        <Button type="submit" variant={confirming ? "default" : "outline"} disabled={resource.pending || !reason.trim()}>
          {resource.pending ? "Closing…" : confirming ? "Confirm: close enquiry" : "Close enquiry"}
        </Button>
        {confirming && <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>Keep open</Button>}
      </div>
    </form>
  </section>;
}
