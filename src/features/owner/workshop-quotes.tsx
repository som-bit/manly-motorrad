"use client";

import type { useCustomerResource } from "@/components/customer-resource";
import { QuoteBuilder } from "@/features/owner/quote-builder";
import { formatPaise } from "@/lib/api/customer";
import { workshopDate, workshopDateTime } from "@/features/owner/owner-format";
import { openEnquiryStatuses, quoteStatusLabel, type OwnerEnquiry } from "@/lib/api/owner-enquiries";

/** The quotes sent for an enquiry, newest first. */
export function WorkshopQuotes({ enquiry, resource, path, onSent }: {
  enquiry: OwnerEnquiry; resource: ReturnType<typeof useCustomerResource<OwnerEnquiry>>; path: string; onSent: () => void;
}) {
  const quotes = [...enquiry.quotes].reverse();
  return <section className="customer-surface" aria-labelledby="enquiry-quotes-title">
    <h2 id="enquiry-quotes-title">Quotes</h2>
    {quotes.length === 0 ? <p className="field-help">No quote sent yet.</p> : <ul className="customer-list">
      {quotes.map((quote) => <li className="customer-item" key={quote.id}>
        <p><span className="order-status" data-status={quote.status}>{quoteStatusLabel[quote.status]}</span> <strong>{formatPaise(quote.pricePaise)}</strong></p>
        <dl className="cart-summary-details">
          <div><dt>Advance</dt><dd>{formatPaise(quote.advancePaise)}</dd></div>
          <div><dt>Balance before dispatch</dt><dd>{formatPaise(quote.balancePaise)}</dd></div>
          <div><dt>Lead time</dt><dd>{quote.leadTime.minDays} to {quote.leadTime.maxDays} days</dd></div>
          <div><dt>Valid until</dt><dd>{workshopDate(quote.validUntil)}</dd></div>
          {quote.paymentTerms && <div><dt>Payment terms</dt><dd>{quote.paymentTerms}</dd></div>}
          {quote.declineReason && <div><dt>Declined because</dt><dd>{quote.declineReason}</dd></div>}
        </dl>
        <p>{quote.specs}</p>
        <p className="field-help">Sent {workshopDateTime(quote.createdAt)}{quote.decidedAt ? ` · decided ${workshopDateTime(quote.decidedAt)}` : ""}</p>
      </li>)}
    </ul>}
    {openEnquiryStatuses.includes(enquiry.status)
      ? <QuoteBuilder key={enquiry.quotes.length} enquiry={enquiry} resource={resource} path={path} onSent={onSent} />
      : <p className="field-help">This enquiry is {enquiry.status}, so no further quote can be sent.</p>}
  </section>;
}
