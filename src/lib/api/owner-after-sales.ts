import { flag, list, moment, oneOf, optionalMoment, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

export const ownerAfterSalesPath = "/api/owner/after-sales";
export const ownerRefundsPath = "/api/owner/refunds";
export const ownerAfterSalesHref = (id: string) => "/admin/after-sales/" + id;

export const requestKinds = ["cancellation", "return", "exchange", "warranty"] as const;
export const requestStatuses = ["requested", "approved", "rejected", "received", "completed", "withdrawn"] as const;
export const requestReasons = ["changed_mind", "ordered_by_mistake", "damaged", "defective", "wrong_item", "not_as_described", "fitment_issue", "other"] as const;
export type RequestKind = typeof requestKinds[number];
export type RequestStatus = typeof requestStatuses[number];
export const kindLabel: Record<RequestKind, string> = { cancellation: "Cancellation", return: "Return", exchange: "Exchange", warranty: "Warranty claim" };
export const requestStatusLabel: Record<RequestStatus, string> = {
  requested: "Requested", approved: "Approved", rejected: "Rejected", received: "Received", completed: "Completed", withdrawn: "Withdrawn",
};
export const reasonLabel: Record<typeof requestReasons[number], string> = {
  changed_mind: "Changed their mind", ordered_by_mistake: "Ordered by mistake", damaged: "Arrived damaged", defective: "Defective",
  wrong_item: "Wrong item", not_as_described: "Not as described", fitment_issue: "Fitment issue", other: "Other",
};

export const refundMethods = ["razorpay", "bank_transfer", "other"] as const;
export const refundStatuses = ["pending", "processed", "failed"] as const;
export const refundMethodLabel: Record<typeof refundMethods[number], string> = { razorpay: "Razorpay", bank_transfer: "Bank transfer", other: "Other" };
export type RefundStatus = typeof refundStatuses[number];

function refund(value: unknown) {
  const row = record(value);
  return {
    id: recordId(row.id), sourceType: oneOf(["order", "custom_order"] as const, row.sourceType), sourceId: recordId(row.sourceId),
    requestId: row.requestId == null ? null : recordId(row.requestId), amountPaise: whole(row.amountPaise),
    method: oneOf(refundMethods, row.method), status: oneOf(refundStatuses, row.status), reference: optionalText(row.reference),
    note: optionalText(row.note), processedAt: optionalMoment(row.processedAt), createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
  };
}
export type OwnerRefund = ReturnType<typeof refund>;
export const parseOwnerRefunds = (value: unknown) => page(value, "refunds", refund);
export const parseOwnerRefund = (value: unknown) => refund(record(value).refund);

function request(value: unknown) {
  const row = record(value);
  return {
    id: recordId(row.id), kind: oneOf(requestKinds, row.kind), orderId: recordId(row.orderId), status: oneOf(requestStatuses, row.status),
    reason: oneOf(requestReasons, row.reason), details: optionalText(row.details),
    items: list(row.items, (entry) => { const item = record(entry); return { name: text(item.name), slug: text(item.slug), quantity: whole(item.quantity) }; }),
    photoIds: list(row.photoIds, recordId), resolutionNote: optionalText(row.resolutionNote), restocked: flag(row.restocked),
    timeline: list(row.timeline, (entry) => { const step = record(entry); return { status: oneOf(requestStatuses, step.status), at: moment(step.at) }; }),
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
  };
}
export type OwnerAfterSalesSummary = ReturnType<typeof request>;
export const parseOwnerAfterSalesList = (value: unknown) => page(value, "requests", request);
export function parseOwnerAfterSales(value: unknown) {
  const row = record(record(value).request);
  return { ...request(row), refunds: row.refunds === undefined ? [] : list(row.refunds, refund) };
}
export type OwnerAfterSales = ReturnType<typeof parseOwnerAfterSales>;
