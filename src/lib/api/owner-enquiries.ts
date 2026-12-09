import { finishes, type Finish } from "@/lib/api/enquiries";
import { list, moment, oneOf, optionalMoment, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

export const ownerEnquiriesPath = "/api/owner/enquiries";
export const ownerEnquiryHref = (id: string) => "/admin/enquiries/" + id;

export const enquiryStatuses = ["submitted", "quoted", "accepted", "declined", "expired", "withdrawn", "closed"] as const;
export type EnquiryStatus = typeof enquiryStatuses[number];
export const quoteStatuses = ["sent", "superseded", "accepted", "declined", "expired", "canceled"] as const;
export type QuoteStatus = typeof quoteStatuses[number];
export const enquiryStatusLabel: Record<EnquiryStatus, string> = {
  submitted: "New", quoted: "Quoted", accepted: "Accepted", declined: "Declined", expired: "Expired", withdrawn: "Withdrawn", closed: "Closed",
};
export const quoteStatusLabel: Record<QuoteStatus, string> = {
  sent: "Sent, awaiting reply", superseded: "Revised", accepted: "Accepted", declined: "Declined", expired: "Expired", canceled: "Canceled",
};
/** An enquiry is open (can be quoted or closed) in these states. */
export const openEnquiryStatuses: readonly EnquiryStatus[] = ["submitted", "quoted", "declined", "expired"];

function bike(value: unknown) {
  const row = record(value);
  return { modelName: text(row.modelName), year: whole(row.year) };
}
function finish(value: unknown): Finish { return oneOf(finishes, value); }

function enquirySummary(value: unknown) {
  const row = record(value);
  return {
    id: recordId(row.id), status: oneOf(enquiryStatuses, row.status), bike: bike(row.bike), part: text(row.part), finish: finish(row.finish),
    photoCount: whole(row.photoCount), noteCount: whole(row.noteCount), customerName: optionalText(record(row.customer).name),
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
    latestQuoteStatus: row.latestQuoteStatus == null ? null : oneOf(quoteStatuses, row.latestQuoteStatus),
  };
}
export type OwnerEnquirySummary = ReturnType<typeof enquirySummary>;
export const parseOwnerEnquiries = (value: unknown) => page(value, "enquiries", enquirySummary);

function ownerQuote(value: unknown) {
  const row = record(value);
  const leadTime = record(row.leadTime);
  return {
    id: recordId(row.id), status: oneOf(quoteStatuses, row.status), specs: text(row.specs),
    pricePaise: whole(row.pricePaise), advancePaise: whole(row.advancePaise), balancePaise: whole(row.balancePaise),
    leadTime: { minDays: whole(leadTime.minDays), maxDays: whole(leadTime.maxDays) },
    paymentTerms: optionalText(row.paymentTerms), validUntil: moment(row.validUntil), createdAt: moment(row.createdAt),
    decidedAt: optionalMoment(row.decidedAt), declineReason: optionalText(row.declineReason),
  };
}
export type OwnerQuote = ReturnType<typeof ownerQuote>;

export function parseOwnerEnquiry(value: unknown) {
  const row = record(record(value).enquiry);
  const customer = record(row.customer);
  return {
    id: recordId(row.id), status: oneOf(enquiryStatuses, row.status), bike: bike(row.bike), part: text(row.part), finish: finish(row.finish),
    finishNote: optionalText(row.finishNote), notes: optionalText(row.notes), closedReason: optionalText(row.closedReason),
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
    photos: list(row.photos, (entry) => { const photo = record(entry); return { id: recordId(photo.id) }; }),
    customer: { name: optionalText(customer.name), email: optionalText(customer.email), phone: optionalText(customer.phone) },
    ownerNotes: list(row.ownerNotes, (entry) => { const note = record(entry); return { id: text(note.id), text: text(note.text), createdAt: moment(note.createdAt) }; }),
    quotes: list(row.quotes, ownerQuote),
  };
}
export type OwnerEnquiry = ReturnType<typeof parseOwnerEnquiry>;
