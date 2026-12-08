import { useState } from "react";
import { formatLeadTime, quoteStatusLabel, WorkStatus, workDate, workDateTime } from "@/features/custom-orders/enquiry-status";
import { QuoteAccept } from "@/features/custom-orders/quote-accept";
import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/api/customer";
import type { EnquiryQuote as Quote } from "@/lib/api/enquiries";

export function QuoteAmounts({ pricePaise, advancePaise, balancePaise }: { pricePaise: number; advancePaise: number; balancePaise: number }) {
  return <dl className="cart-summary-details checkout-totals work-details work-amounts">
    <div><dt>Advance, paid on acceptance</dt><dd>{formatPaise(advancePaise)}</dd></div>
    <div><dt>Balance, due before dispatch</dt><dd>{balancePaise ? formatPaise(balancePaise) : "None"}</dd></div>
    <div className="cart-subtotal"><dt>Total, shipping included</dt><dd><strong>{formatPaise(pricePaise)}</strong></dd></div>
  </dl>;
}

export function EnquiryQuote({ enquiryId, quote, live, latest, busy, next, onBusyChange, onDecline, onConflict }: {
  enquiryId: string; quote: Quote; live: boolean; latest: boolean; busy: boolean; next: string;
  onBusyChange: (busy: boolean) => void; onDecline: (reason: string) => Promise<boolean>; onConflict: () => void;
}) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const headingId = `quote-${quote.id}`;
  const body = <>
    <div className="work-section-head">
      <h3 id={headingId}>{latest ? "Your quote" : "Earlier quote"}</h3>
      <WorkStatus status={quote.status} label={quoteStatusLabel[quote.status]} />
    </div>
    <p className="quote-specs">{quote.specs}</p>
    <QuoteAmounts {...quote} />
    <dl className="cart-summary-details work-details">
      <div><dt>Lead time</dt><dd>{formatLeadTime(quote.leadTime)}</dd></div>
      {quote.paymentTerms && <div><dt>Payment terms</dt><dd>{quote.paymentTerms}</dd></div>}
      <div><dt>{live ? "Valid until" : "Was valid until"}</dt><dd>
        <time dateTime={quote.validUntil}>{workDateTime.format(new Date(quote.validUntil))}</time></dd></div>
      {quote.decidedAt && <div><dt>Decided</dt><dd><time dateTime={quote.decidedAt}>{workDate.format(new Date(quote.decidedAt))}</time></dd></div>}
      {quote.declineReason && <div><dt>Your reason</dt><dd>{quote.declineReason}</dd></div>}
    </dl>
  </>;
  if (!live) return <details className="shopping-summary checkout-panel quote-card" open={latest}>
    <summary>{latest ? "Latest quote" : "Earlier quote"} · {quoteStatusLabel[quote.status]} · {formatPaise(quote.pricePaise)}</summary>
    {body}
  </details>;

  return <section className="shopping-summary checkout-panel quote-card" data-live="true" aria-labelledby={headingId}>
    {body}
    {!declining ? <>
      <QuoteAccept enquiryId={enquiryId} quote={quote} disabled={busy} next={next} onBusyChange={onBusyChange} onConflict={onConflict} />
      <div><Button variant="outline" disabled={busy} onClick={() => setDeclining(true)}>Decline quote</Button></div>
    </> : <form className="account-form quote-decline" onSubmit={(event) => {
      event.preventDefault();
      void onDecline(reason.trim()).then((done) => { if (done) setDeclining(false); });
    }}>
      <label htmlFor={`decline-${quote.id}`}>Reason <span className="field-optional">Optional</span>
        <textarea id={`decline-${quote.id}`} rows={3} maxLength={500} value={reason} disabled={busy}
          onChange={(event) => setReason(event.currentTarget.value)} aria-describedby={`decline-help-${quote.id}`} />
        <span className="field-help" id={`decline-help-${quote.id}`}>Tell the workshop what to change, such as price, finish or lead time.</span>
      </label>
      <div className="storefront-actions">
        <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Declining…" : "Decline quote"}</Button>
        <Button variant="outline" disabled={busy} onClick={() => setDeclining(false)}>Keep quote</Button>
      </div>
    </form>}
  </section>;
}
