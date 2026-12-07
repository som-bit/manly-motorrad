import { AuthError, requestApi } from "@/lib/auth-client";
import { fetchBrowserApi } from "@/lib/browser-api";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import { isOrderId } from "@/lib/storefront-validation";

export const enquiriesPath = "/api/users/me/enquiries";
export const enquiryHref = (id: string) => "/enquiries/" + id;
export const enquiryPhotoSrc = (enquiryId: string, photoId: string) => `/api/enquiries/${enquiryId}/photos/${photoId}`;

export const enquiryStatuses = ["submitted", "quoted", "accepted", "declined", "expired", "withdrawn", "closed"] as const;
export const quoteStatuses = ["sent", "superseded", "accepted", "declined", "expired", "canceled"] as const;
export const finishes = ["gloss_twill", "matte_twill", "forged_gloss", "forged_matte", "other"] as const;
export type EnquiryStatus = typeof enquiryStatuses[number];
export type QuoteStatus = typeof quoteStatuses[number];
export type Finish = typeof finishes[number];
export const finishLabel: Record<Finish, string> = {
  gloss_twill: "Gloss twill", matte_twill: "Matte twill", forged_gloss: "Forged gloss", forged_matte: "Forged matte", other: "Other finish",
};
export const openEnquiryStatuses: readonly EnquiryStatus[] = ["submitted", "quoted", "expired", "declined"];

export type LeadTime = { minDays: number; maxDays: number };
export type Bike = { modelName: string; year: number };
export type EnquiryQuote = {
  id: string; status: QuoteStatus; specs: string; pricePaise: number; advancePaise: number; balancePaise: number;
  leadTime: LeadTime; paymentTerms: string | null; validUntil: string; createdAt: string; decidedAt: string | null;
  declineReason: string | null;
};
export type EnquiryPhoto = { id: string; src: string };
export type Enquiry = {
  id: string; status: EnquiryStatus; bike: Bike; part: string; finish: Finish; finishNote: string | null;
  notes: string | null; photos: EnquiryPhoto[]; closedReason: string | null; createdAt: string; updatedAt: string;
  quotes: EnquiryQuote[];
};

// Small strict readers shared with custom-order-api.ts.
export function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid API object");
  return value as Record<string, unknown>;
}
export function list<T>(value: unknown, parse: (entry: unknown) => T, max = 100): T[] {
  if (!Array.isArray(value) || value.length > max) throw new Error("Invalid API list");
  return value.map(parse);
}
export function text(value: unknown, max = 4000) {
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid API text");
  return value;
}
export function nullableText(value: unknown, max = 4000) {
  return value === null ? null : text(value, max);
}
export function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new Error("Invalid API number");
  return value;
}
export function dateTime(value: unknown) {
  const date = text(value, 40);
  if (!Number.isFinite(Date.parse(date))) throw new Error("Invalid API date");
  return date;
}
export function nullableDateTime(value: unknown) {
  return value === null ? null : dateTime(value);
}
export function id(value: unknown) {
  if (!isOrderId(value)) throw new Error("Invalid API id");
  return value;
}
export function oneOf<T extends string>(values: readonly T[], value: unknown): T {
  const match = values.find((entry) => entry === value);
  if (!match) throw new Error("Invalid API status");
  return match;
}
export function parseBike(value: unknown): Bike {
  const bike = object(value);
  return { modelName: text(bike.modelName, 100), year: integer(bike.year, 1950, 9999) };
}
export function parseLeadTime(value: unknown): LeadTime {
  const lead = object(value);
  const minDays = integer(lead.minDays, 1, 365);
  const maxDays = integer(lead.maxDays, minDays, 365);
  return { minDays, maxDays };
}

function parseQuote(value: unknown): EnquiryQuote {
  const quote = object(value);
  if (quote.currency !== "INR" || quote.shippingIncluded !== true) throw new Error("Invalid quote");
  const pricePaise = integer(quote.pricePaise, 1);
  const advancePaise = integer(quote.advancePaise, 1, pricePaise);
  const balancePaise = integer(quote.balancePaise);
  if (advancePaise + balancePaise !== pricePaise) throw new Error("Invalid quote amounts");
  return {
    id: id(quote.id), status: oneOf(quoteStatuses, quote.status), specs: text(quote.specs), pricePaise, advancePaise, balancePaise,
    leadTime: parseLeadTime(quote.leadTime), paymentTerms: nullableText(quote.paymentTerms, 500),
    validUntil: dateTime(quote.validUntil), createdAt: dateTime(quote.createdAt), decidedAt: nullableDateTime(quote.decidedAt),
    declineReason: nullableText(quote.declineReason, 500),
  };
}

function parseEnquiryValue(value: unknown): Enquiry {
  const enquiry = object(value);
  const enquiryId = id(enquiry.id);
  return {
    id: enquiryId, status: oneOf(enquiryStatuses, enquiry.status), bike: parseBike(enquiry.bike),
    part: text(enquiry.part, 120), finish: oneOf(finishes, enquiry.finish),
    finishNote: nullableText(enquiry.finishNote, 200), notes: nullableText(enquiry.notes, 2000),
    // Photos are re-pointed at the same-origin photo proxy; the API URL is only checked.
    photos: list(enquiry.photos, (entry) => {
      const photo = object(entry);
      const photoId = id(photo.id);
      if (photo.url !== `${enquiriesPath}/${enquiryId}/photos/${photoId}`) throw new Error("Invalid photo");
      return { id: photoId, src: enquiryPhotoSrc(enquiryId, photoId) };
    }, 5),
    closedReason: nullableText(enquiry.closedReason, 500), createdAt: dateTime(enquiry.createdAt),
    updatedAt: dateTime(enquiry.updatedAt), quotes: list(enquiry.quotes, parseQuote, 20),
  };
}

export function parseEnquiry(value: unknown) {
  return parseEnquiryValue(object(value).enquiry);
}
export function parseEnquiries(value: unknown) {
  return list(object(value).enquiries, parseEnquiryValue, 50);
}

export const quoteConflictMessages: Record<string, string> = {
  quote_superseded: "A newer quote replaced this one. Review the latest quote.",
  quote_expired: "This quote has expired. The workshop can send a new one.",
  quote_declined: "This quote was already declined.",
  quote_accepted: "This quote was already accepted.",
  quote_not_open: "This quote is no longer open.",
  enquiry_not_open: "This enquiry is no longer open.",
};
export function enquiryConflictMessage(error: unknown) {
  if (!(error instanceof AuthError) || error.status !== 409) return undefined;
  const code = error.code ?? error.fields.find((field) => field.code)?.code;
  return code ? quoteConflictMessages[code] : undefined;
}

export const quotePath = (enquiryId: string, quoteId: string, action: "accept" | "decline") =>
  `${enquiriesPath}/${enquiryId}/quotes/${quoteId}/${action}`;
export const withdrawPath = (enquiryId: string) => `${enquiriesPath}/${enquiryId}/withdraw`;

export async function acceptQuote(enquiryId: string, quoteId: string, addressId: string, signal?: AbortSignal) {
  const result = await requestApi("enquiries.quote.accept", quotePath(enquiryId, quoteId, "accept"), "POST", { addressId }, signal);
  try {
    const data = object(result.data);
    const customOrder = object(data.customOrder);
    return { enquiry: parseEnquiry(data), customOrderId: id(customOrder.id) };
  } catch {
    throw new AuthError("We couldn’t read the response. Check your enquiry before trying again.", 502, [], null, result.requestId);
  }
}

// requestApi sends JSON only, so the photo upload posts FormData to the dedicated upload proxy.
export async function submitEnquiry(data: FormData): Promise<Enquiry> {
  let response: Response;
  try {
    response = await fetchBrowserApi("enquiries.create", "/api/enquiries", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "X-Requested-With": "manly-storefront" }, body: data, signal: AbortSignal.timeout(70000),
    });
  } catch {
    throw new AuthError("We couldn’t confirm your enquiry was sent. Check My enquiries before sending it again.", 502);
  }
  const requestId = validRequestId(response.headers.get(REQUEST_ID_HEADER));
  const result: unknown = await response.json().catch(() => null);
  const body = result && typeof result === "object" ? result as Record<string, unknown> : {};
  if (!response.ok) {
    const fields = Array.isArray(body.errors) ? body.errors.flatMap((entry: unknown) => {
      const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
      return typeof item.field === "string" && typeof item.message === "string" ? [{ field: item.field, message: item.message }] : [];
    }) : [];
    const message = response.status === 413 ? "Each photo must be 4 MiB or smaller."
      : response.status === 429 ? "You’ve sent several enquiries recently. Try again later."
      : typeof body.message === "string" ? body.message : "We couldn’t send your enquiry. Try again.";
    throw new AuthError(message, response.status, fields, response.headers.get("retry-after"), requestId);
  }
  try {
    if (response.status !== 201 || body.success !== true || body.statusCode !== 201) throw new Error("Invalid response");
    return parseEnquiry(body.data);
  } catch {
    throw new AuthError("We couldn’t read the response. Check My enquiries before sending it again.", 502, [], null, requestId);
  }
}
