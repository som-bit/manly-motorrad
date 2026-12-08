import type { CustomOrderStatus, PaymentStageStatus } from "@/lib/api/custom-orders";
import type { EnquiryStatus, LeadTime, QuoteStatus } from "@/lib/api/enquiries";

export const enquiryStatusLabel: Record<EnquiryStatus, string> = {
  submitted: "Awaiting quote", quoted: "Quote ready", accepted: "Quote accepted", declined: "Quote declined",
  expired: "Quote expired", withdrawn: "Withdrawn", closed: "Closed",
};
export const quoteStatusLabel: Record<QuoteStatus, string> = {
  sent: "Awaiting your decision", superseded: "Replaced by a newer quote", accepted: "Accepted", declined: "Declined",
  expired: "Expired", canceled: "Withdrawn",
};
export const customOrderStatusLabel: Record<CustomOrderStatus, string> = {
  awaiting_advance: "Awaiting advance", accepted: "Advance received", in_production: "In production",
  quality_check: "Quality check", ready_for_dispatch: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered",
  canceled: "Canceled",
};
export const paymentStatusLabel: Record<PaymentStageStatus, string> = {
  not_required: "Not required", unpaid: "Unpaid", processing: "Payment processing", paid: "Paid",
};

type Tone = "waiting" | "done" | "muted" | "active";
const tones: Record<string, Tone> = {
  submitted: "waiting", quoted: "active", sent: "active", awaiting_advance: "waiting", unpaid: "waiting", processing: "waiting",
  accepted: "done", paid: "done", delivered: "done", shipped: "done",
  in_production: "active", quality_check: "active", ready_for_dispatch: "active",
};

// One badge for every enquiry, quote, order and payment status; colour comes from the tone, not the raw status.
export function WorkStatus({ status, label, live = false }: { status: string; label: string; live?: boolean }) {
  return <p className="order-status work-status" data-tone={tones[status] ?? "muted"} role={live ? "status" : undefined}>{label}</p>;
}

export const workDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
export const workDateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export function formatLeadTime({ minDays, maxDays }: LeadTime) {
  return minDays === maxDays ? `${minDays} days` : `${minDays}–${maxDays} days`;
}
