import { finishes } from "@/lib/api/enquiries";
import { flag, list, moment, oneOf, optionalMoment, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

export const ownerCustomOrdersPath = "/api/owner/custom-orders";
export const ownerCustomOrderHref = (id: string) => "/admin/custom-orders/" + id;

export const productionStatuses = [
  "awaiting_advance", "accepted", "in_production", "quality_check", "ready_for_dispatch", "shipped", "delivered", "canceled",
] as const;
export type ProductionStatus = typeof productionStatuses[number];
export const productionLabel: Record<ProductionStatus, string> = {
  awaiting_advance: "Awaiting advance", accepted: "Accepted", in_production: "In production", quality_check: "Quality check",
  ready_for_dispatch: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered", canceled: "Canceled",
};
/** The one-way production line. `accepted` is set only by the customer paying the advance. */
const line = ["accepted", "in_production", "quality_check", "ready_for_dispatch", "shipped", "delivered"] as const;
export type AdvanceTarget = typeof line[number];
export function nextProductionStatus(status: ProductionStatus): AdvanceTarget | null {
  const index = line.findIndex((entry) => entry === status);
  return index >= 0 && index < line.length - 1 ? line[index + 1] : null;
}
const paymentStatuses = ["not_required", "unpaid", "processing", "paid"] as const;
export type PaymentStage = { amountPaise: number; status: typeof paymentStatuses[number]; paidAt: string | null };
export const paymentLabel: Record<PaymentStage["status"], string> = {
  not_required: "Not required", unpaid: "Unpaid", processing: "Processing", paid: "Paid",
};

function stage(value: unknown): PaymentStage {
  const row = record(value);
  return { amountPaise: whole(row.amountPaise), status: oneOf(paymentStatuses, row.status), paidAt: optionalMoment(row.paidAt) };
}
function bike(value: unknown) {
  const row = record(value);
  return { modelName: text(row.modelName), year: whole(row.year) };
}

function summary(value: unknown) {
  const row = record(value);
  const payments = record(row.payments);
  return {
    id: recordId(row.id), status: oneOf(productionStatuses, row.status), customerName: optionalText(record(row.customer).name),
    bike: bike(row.bike), part: text(row.part), pricePaise: whole(row.pricePaise), balanceDuePaise: whole(row.balanceDuePaise),
    advance: stage(payments.advance), balance: stage(payments.balance), reconciliationRequired: flag(row.reconciliationRequired),
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
  };
}
export type OwnerCustomOrderSummary = ReturnType<typeof summary>;
export const parseOwnerCustomOrders = (value: unknown) => page(value, "customOrders", summary);

export function parseOwnerCustomOrder(value: unknown) {
  const row = record(record(value).customOrder);
  const payments = record(row.payments);
  const leadTime = record(row.leadTime);
  const customer = record(row.customer);
  const address = record(row.deliveryAddress);
  const shipment = row.shipment == null ? null : record(row.shipment);
  const cancellation = row.cancellation == null ? null : record(row.cancellation);
  return {
    id: recordId(row.id), enquiryId: recordId(row.enquiryId), status: oneOf(productionStatuses, row.status), bike: bike(row.bike),
    part: text(row.part), finish: oneOf(finishes, row.finish), finishNote: optionalText(row.finishNote), specs: text(row.specs),
    pricePaise: whole(row.pricePaise), leadTime: { minDays: whole(leadTime.minDays), maxDays: whole(leadTime.maxDays) },
    paymentTerms: optionalText(row.paymentTerms), advance: stage(payments.advance), balance: stage(payments.balance),
    balanceDuePaise: whole(row.balanceDuePaise), reconciliationRequired: flag(row.reconciliationRequired),
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
    customer: { name: optionalText(customer.name), email: optionalText(customer.email), phone: optionalText(customer.phone) },
    deliveryAddress: [address.fullName, address.line1, address.line2, address.landmark, address.locality, address.city, address.state, address.pincode, address.country]
      .map(optionalText).filter((part): part is string => Boolean(part)),
    shipment: shipment && {
      carrier: text(shipment.carrier), trackingNumber: text(shipment.trackingNumber), shippedAt: moment(shipment.shippedAt),
      deliveredAt: optionalMoment(shipment.deliveredAt),
    },
    timeline: list(row.timeline, (entry) => { const step = record(entry); return { status: oneOf(productionStatuses, step.status), at: moment(step.at) }; }),
    cancellation: cancellation && {
      reason: text(cancellation.reason), canceledBy: oneOf(["owner", "customer"] as const, cancellation.canceledBy),
      canceledAt: moment(cancellation.canceledAt), refundDuePaise: whole(cancellation.refundDuePaise),
    },
    notes: list(row.notes, (entry) => { const note = record(entry); return { id: text(note.id), text: text(note.text), createdAt: moment(note.createdAt) }; }),
  };
}
export type OwnerCustomOrder = ReturnType<typeof parseOwnerCustomOrder>;
