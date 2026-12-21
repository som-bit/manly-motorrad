import { flag, moment, oneOf, optionalMoment, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

// Owner coupons: GET/POST /api/owner/coupons, GET/PATCH/DELETE /api/owner/coupons/{id}.
// Code, kind and value are fixed once a coupon exists; deactivate it and make a new one instead.
export const ownerCouponsPath = "/api/owner/coupons";
export const couponKinds = ["percent", "fixed"] as const;
export type CouponKind = typeof couponKinds[number];

export type OwnerCoupon = {
  id: string; code: string; description: string | null; kind: CouponKind; value: number; maxDiscountPaise: number | null;
  minSubtotalPaise: number; startsAt: string | null; expiresAt: string | null; usageLimit: number | null;
  perCustomerLimit: number | null; usedCount: number; active: boolean; public: boolean;
};

const nullableWhole = (value: unknown) => (value == null ? null : whole(value));

export function parseOwnerCoupon(value: unknown): OwnerCoupon {
  const coupon = record(value);
  return {
    id: recordId(coupon.id), code: text(coupon.code), description: optionalText(coupon.description),
    kind: oneOf(couponKinds, coupon.kind), value: whole(coupon.value), maxDiscountPaise: nullableWhole(coupon.maxDiscountPaise),
    minSubtotalPaise: whole(coupon.minSubtotalPaise), startsAt: optionalMoment(coupon.startsAt), expiresAt: optionalMoment(coupon.expiresAt),
    usageLimit: nullableWhole(coupon.usageLimit), perCustomerLimit: nullableWhole(coupon.perCustomerLimit),
    usedCount: whole(coupon.usedCount), active: flag(coupon.active), public: flag(coupon.public),
  };
}
export const parseOwnerCouponRecord = (value: unknown) => parseOwnerCoupon(record(value).coupon);
export const parseOwnerCoupons = (value: unknown) => page(value, "coupons", parseOwnerCoupon);
/** A delete answers with the removed id; the list drops that row. */
export function parseDeletedCoupon(value: unknown) {
  return recordId(record(value).id);
}

export function couponIsExpired(coupon: OwnerCoupon, now = Date.now()) {
  return coupon.expiresAt !== null && Date.parse(moment(coupon.expiresAt)) < now;
}
/** Used coupons can't be deleted; the owner deactivates them. */
export const couponIsDeletable = (coupon: OwnerCoupon) => coupon.usedCount === 0;

// Dates are picked as calendar days in India (IST, +05:30): a start is the start of that day, an expiry its last second.
const ist = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
export const isoToDay = (iso: string | null) => (iso ? ist.format(new Date(iso)) : "");
export const dayToIso = (day: string, end: boolean) => `${day}T${end ? "23:59:59" : "00:00:00"}+05:30`;

export type CouponDraft = {
  code: string; kind: CouponKind; value: string; description: string; maxDiscount: string; minSubtotal: string;
  startsOn: string; expiresOn: string; usageLimit: string; perCustomerLimit: string; active: boolean; public: boolean;
};
export const emptyCouponDraft: CouponDraft = {
  code: "", kind: "percent", value: "", description: "", maxDiscount: "", minSubtotal: "", startsOn: "", expiresOn: "",
  usageLimit: "", perCustomerLimit: "1", active: true, public: false,
};
export function couponToDraft(coupon: OwnerCoupon): CouponDraft {
  return {
    code: coupon.code, kind: coupon.kind, value: coupon.kind === "fixed" ? rupees(coupon.value) : String(coupon.value),
    description: coupon.description ?? "", maxDiscount: coupon.maxDiscountPaise === null ? "" : rupees(coupon.maxDiscountPaise),
    minSubtotal: coupon.minSubtotalPaise ? rupees(coupon.minSubtotalPaise) : "", startsOn: isoToDay(coupon.startsAt),
    expiresOn: isoToDay(coupon.expiresAt), usageLimit: coupon.usageLimit === null ? "" : String(coupon.usageLimit),
    perCustomerLimit: coupon.perCustomerLimit === null ? "" : String(coupon.perCustomerLimit), active: coupon.active, public: coupon.public,
  };
}
const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));
const toPaise = (input: string) => {
  const match = /^([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(input.trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
};
const toCount = (input: string) => (/^[0-9]+$/.test(input.trim()) ? Number(input.trim()) : null);
const codePattern = /^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/;
const maxPaise = 100_000_000;

/** Checks the draft and builds the request body; `errors` is keyed by input id. Create sends everything, edit only what can change. */
export function buildCouponBody(draft: CouponDraft, editing: boolean) {
  const errors: Record<string, string> = {};
  const body: Record<string, unknown> = {};
  if (!editing) {
    if (!codePattern.test(draft.code.trim())) errors.code = "Use 3 to 32 letters, numbers, dashes or underscores, starting with a letter or number.";
    body.code = draft.code.trim();
    body.kind = draft.kind;
    const value = draft.kind === "percent" ? toCount(draft.value) : toPaise(draft.value);
    if (value === null || value < 1 || (draft.kind === "percent" && value > 100) || value > maxPaise) {
      errors.value = draft.kind === "percent" ? "Enter a whole percentage from 1 to 100." : "Enter an amount in rupees, at least 1, with at most 2 decimals.";
    }
    body.value = value;
  }
  const description = draft.description.trim();
  if (description.length > 200) errors.description = "Keep the description to 200 characters or fewer.";
  body.description = description || null;
  if (draft.kind === "percent") {
    const cap = draft.maxDiscount.trim() ? toPaise(draft.maxDiscount) : null;
    if (draft.maxDiscount.trim() && (cap === null || cap < 1 || cap > maxPaise)) errors.maxDiscount = "Enter the largest discount in rupees, at least 1.";
    body.maxDiscountPaise = cap;
  }
  const min = draft.minSubtotal.trim() ? toPaise(draft.minSubtotal) : 0;
  if (min === null || min > maxPaise) errors.minSubtotal = "Enter the minimum order in rupees, or leave it empty.";
  body.minSubtotalPaise = min;
  if (draft.startsOn && draft.expiresOn && draft.expiresOn < draft.startsOn) errors.expiresOn = "Expiry must be on or after the start date.";
  body.startsAt = draft.startsOn ? dayToIso(draft.startsOn, false) : null;
  body.expiresAt = draft.expiresOn ? dayToIso(draft.expiresOn, true) : null;
  const usage = draft.usageLimit.trim() ? toCount(draft.usageLimit) : null;
  if (draft.usageLimit.trim() && (usage === null || usage < 1)) errors.usageLimit = "Enter a whole number of at least 1, or leave it empty for no limit.";
  body.usageLimit = usage;
  const perCustomer = draft.perCustomerLimit.trim() ? toCount(draft.perCustomerLimit) : null;
  if (draft.perCustomerLimit.trim() && (perCustomer === null || perCustomer < 1)) errors.perCustomerLimit = "Enter a whole number of at least 1, or leave it empty for no limit.";
  body.perCustomerLimit = perCustomer;
  body.active = draft.active;
  body.public = draft.public;
  return { errors, body };
}

