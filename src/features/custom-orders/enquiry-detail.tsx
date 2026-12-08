"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { WorkCustomer, WorkPage } from "@/features/custom-orders/customer-enquiries";
import { EnquiryPhotos } from "@/features/custom-orders/enquiry-photos";
import { EnquiryQuote } from "@/features/custom-orders/enquiry-quote";
import { enquiryStatusLabel, WorkStatus, workDate } from "@/features/custom-orders/enquiry-status";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { customOrderHref, customOrdersPath, parseCustomOrders } from "@/lib/api/custom-orders";
import {
  enquiriesPath, enquiryConflictMessage, enquiryHref, finishLabel, openEnquiryStatuses, parseEnquiry, quotePath, withdrawPath,
  type Enquiry,
} from "@/lib/api/enquiries";
import { safeOrderError } from "@/lib/api/orders";

type Initial = { enquiry?: Enquiry; customOrders?: ReturnType<typeof parseCustomOrders> };

function CustomOrderLink({ enquiryId, initial }: { enquiryId: string; initial?: Initial["customOrders"] }) {
  const orders = useCustomerResource("customOrders.list", customOrdersPath, parseCustomOrders, initial);
  const order = orders.data?.find((entry) => entry.enquiryId === enquiryId);
  if (!order) return null;
  return <div><Button asChild><Link href={customOrderHref(order.id)}>Go to your custom order</Link></Button></div>;
}

function EnquirySummary({ enquiry }: { enquiry: Enquiry }) {
  return <section className="shopping-summary checkout-panel" aria-labelledby="enquiry-summary-heading">
    <h2 id="enquiry-summary-heading">Your request</h2>
    <dl className="cart-summary-details work-details">
      <div><dt>Motorcycle</dt><dd>{enquiry.bike.modelName} · {enquiry.bike.year}</dd></div>
      <div><dt>Part</dt><dd>{enquiry.part}</dd></div>
      <div><dt>Finish</dt><dd>{finishLabel[enquiry.finish]}{enquiry.finishNote && ` — ${enquiry.finishNote}`}</dd></div>
      <div><dt>Sent</dt><dd><time dateTime={enquiry.createdAt}>{workDate.format(new Date(enquiry.createdAt))}</time></dd></div>
    </dl>
    {enquiry.notes && <div><h3>Notes</h3><p className="quote-specs">{enquiry.notes}</p></div>}
    <h3>Reference photos</h3>
    <EnquiryPhotos photos={enquiry.photos} />
  </section>;
}

function EnquiryView({ id, justSent, initial }: { id: string; justSent: boolean; initial?: Initial }) {
  const next = enquiryHref(id);
  const resource = useCustomerResource("enquiries.detail", `${enquiriesPath}/${id}`, parseEnquiry, initial?.enquiry);
  const [busy, setBusy] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [message, setMessage] = useState(justSent ? "Enquiry sent. The workshop will reply with a quote here." : "");
  const { refresh } = resource;
  const onConflict = useCallback(() => refresh(), [refresh]);

  if (resource.loading) return <LoadingRows label="Loading your enquiry" variant="cart" count={2} />;
  if (resource.error) {
    if (resource.error.status === 404) return <StatePanel title="Enquiry not found" description="This enquiry isn’t available in your account."
      actions={<Button asChild variant="outline"><Link href="/enquiries">Back to My enquiries</Link></Button>} />;
    return <ApiFeedback error={safeOrderError(resource.error, "We couldn’t load this enquiry.")} next={next}
      retry={resource.error.status === 401 ? undefined : resource.retry} />;
  }
  const enquiry = resource.data;
  if (!enquiry) return null;
  const pending = busy || resource.pending;
  const open = openEnquiryStatuses.includes(enquiry.status);
  const latestQuote = enquiry.quotes.at(-1);
  const writeError = resource.writeError && new AuthError(enquiryConflictMessage(resource.writeError) ?? resource.writeError.message,
    resource.writeError.status, resource.writeError.fields, resource.writeError.retryAfter, resource.writeError.requestId);

  async function decline(quoteId: string, reason: string) {
    setMessage("");
    const done = await resource.write("enquiries.quote.decline", quotePath(id, quoteId, "decline"), "POST", reason ? { reason } : {});
    if (done) { logBrowserEvent("ui.enquiry_quote_decided"); setMessage("Quote declined. The workshop can send a revised quote."); }
    return done;
  }
  async function withdraw() {
    setMessage("");
    if (await resource.write("enquiries.withdraw", withdrawPath(id), "POST")) {
      logBrowserEvent("ui.enquiry_withdrawn");
      setConfirmWithdraw(false);
      setMessage("Enquiry withdrawn.");
    }
  }

  return <div className="work-stack">
    <WorkStatus status={enquiry.status} label={enquiryStatusLabel[enquiry.status]} live />
    <ActionConfirmation message={message} />
    <ApiFeedback error={writeError} next={next} focus />
    {enquiry.closedReason && <div className="form-warning"><p>Closed by the workshop: {enquiry.closedReason}</p></div>}
    {enquiry.status === "accepted" && <CustomOrderLink enquiryId={enquiry.id} initial={initial?.customOrders} />}
    <div className="checkout-grid">
      <EnquirySummary enquiry={enquiry} />
      <div className="work-stack">
        {enquiry.quotes.length === 0 && <section className="shopping-summary checkout-panel"><h2>Quote</h2>
          <p className="field-help">{enquiry.status === "submitted"
            ? "The workshop is reviewing your request. Quotes usually arrive within a few working days, and will appear here."
            : "No quote yet. It will appear here when it’s ready."}</p></section>}
        {[...enquiry.quotes].reverse().map((quote) => <EnquiryQuote key={quote.id} enquiryId={enquiry.id} quote={quote}
          live={enquiry.status === "quoted" && quote.status === "sent"} latest={quote.id === latestQuote?.id} busy={pending} next={next}
          onBusyChange={setBusy} onConflict={onConflict} onDecline={(reason) => decline(quote.id, reason)} />)}
        {open && <section className="shopping-summary checkout-panel" aria-labelledby="withdraw-heading">
          <h2 id="withdraw-heading">Changed your mind?</h2>
          {!confirmWithdraw ? <div><Button variant="outline" disabled={pending} onClick={() => setConfirmWithdraw(true)}>Withdraw enquiry</Button></div>
            : <div className="form-warning work-stack">
              <p>Withdraw this enquiry? Any open quote is canceled, and this can’t be undone.</p>
              <div className="storefront-actions">
                <Button variant="destructive" disabled={pending} onClick={() => { void withdraw(); }}>{pending ? "Withdrawing…" : "Yes, withdraw"}</Button>
                <Button variant="outline" disabled={pending} onClick={() => setConfirmWithdraw(false)}>Keep enquiry</Button>
              </div>
            </div>}
        </section>}
      </div>
    </div>
  </div>;
}

/** `initial`: the enquiry and custom-order list already read on the server, when they could be. */
export function EnquiryDetail({ id, justSent, initial }: { id?: string; justSent: boolean; initial?: Initial }) {
  return <WorkPage title="Enquiry" back={{ href: "/enquiries", label: "Back to My enquiries" }}>
    <WorkCustomer next={id ? enquiryHref(id) : "/enquiries"}>
      {id ? <EnquiryView key={id} id={id} justSent={justSent} initial={initial} />
        : <StatePanel title="Enquiry not found" description="This enquiry isn’t available in your account." />}
    </WorkCustomer>
  </WorkPage>;
}
