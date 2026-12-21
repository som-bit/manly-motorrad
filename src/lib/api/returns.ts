import { AuthError } from "@/lib/api/client";
import { fetchBrowserApi } from "@/lib/api/browser";
import { dateTime, id, integer, list, nullableDateTime, nullableText, object, oneOf, text } from "@/lib/api/enquiries";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import { isOrderId, productSlugPattern } from "@/lib/storefront-validation";

// Customer returns: GET me/orders/{id}/return-eligibility, POST me/orders/{id}/returns (multipart),
// GET me/returns and me/returns/{id}. The backend decides eligibility; this only reads and shows it.
export const returnsPath = "/api/users/me/returns";
export const eligibilityPath = (orderId: string) => `/api/users/me/orders/${orderId}/return-eligibility`;
export const returnFormHref = (orderId: string) => `/orders/${orderId}/return`;

export const returnReasons = ["damaged_in_transit", "wrong_item", "defective", "fitment_issue"] as const;
export type ReturnReason = typeof returnReasons[number];
export const returnReasonLabel: Record<ReturnReason, string> = {
  damaged_in_transit: "Damaged in transit", wrong_item: "Wrong item received", defective: "Defective", fitment_issue: "Fitment issue",
};
const allReasons = [...returnReasons, "changed_mind", "ordered_by_mistake", "damaged", "not_as_described", "other"] as const;
const reasonLabel = (reason: typeof allReasons[number]) =>
  (returnReasonLabel as Record<string, string>)[reason] ?? reason.replace(/_/g, " ").replace(/^./, (letter) => letter.toUpperCase());

export const returnStatuses = ["requested", "approved", "rejected", "received", "completed", "withdrawn"] as const;
export type ReturnStatus = typeof returnStatuses[number];
export const returnStatusLabel: Record<ReturnStatus, string> = {
  requested: "Return requested", approved: "Return approved", rejected: "Return declined",
  received: "Part received", completed: "Return completed", withdrawn: "Return withdrawn",
};

export type ReturnEligibility = {
  orderId: string; eligible: boolean; message: string | null; code: string | null; windowEndsAt: string | null;
  items: { name: string; slug: string; orderedQuantity: number; returnableQuantity: number }[];
};
export type CustomerReturn = {
  id: string; orderId: string; status: ReturnStatus; reason: string; details: string | null;
  items: { name: string; slug: string; quantity: number }[]; photoCount: number; resolutionNote: string | null;
  timeline: { status: ReturnStatus; at: string }[]; createdAt: string;
};

export function parseEligibility(data: unknown): ReturnEligibility {
  const value = object(object(data).eligibility);
  if (typeof value.eligible !== "boolean" || value.returnShippingPaidBy !== "shop") throw new Error("Invalid return eligibility");
  return {
    orderId: id(value.orderId), eligible: value.eligible, code: nullableText(value.code, 80), message: nullableText(value.message, 400),
    windowEndsAt: nullableDateTime(value.windowEndsAt),
    items: list(value.items, (entry) => {
      const item = object(entry);
      const slug = text(item.slug, 200);
      if (!productSlugPattern.test(slug)) throw new Error("Invalid return item");
      return { name: text(item.name, 200), slug, orderedQuantity: integer(item.orderedQuantity, 1, 999), returnableQuantity: integer(item.returnableQuantity, 0, 999) };
    }),
  };
}

export function parseReturn(entry: unknown): CustomerReturn {
  const value = object(entry);
  if (value.kind !== "return") throw new Error("Invalid return");
  return {
    id: id(value.id), orderId: id(value.orderId), status: oneOf(returnStatuses, value.status),
    reason: reasonLabel(oneOf(allReasons, value.reason)), details: nullableText(value.details, 2000),
    items: list(value.items, (item) => {
      const row = object(item);
      return { name: text(row.name, 200), slug: text(row.slug, 200), quantity: integer(row.quantity, 1, 999) };
    }),
    photoCount: list(value.photoIds, id, 10).length, resolutionNote: nullableText(value.resolutionNote, 2000),
    timeline: list(value.timeline, (item) => {
      const row = object(item);
      return { status: oneOf(returnStatuses, row.status), at: dateTime(row.at) };
    }),
    createdAt: dateTime(value.createdAt),
  };
}

export function parseReturns(data: unknown): CustomerReturn[] {
  return list(object(data).requests, parseReturn, 100);
}

// Client-side checks mirror the backend limits: 1 to 5 photos, JPEG/PNG/WebP, 5 MB each, comment up to 1000.
export const maxReturnPhotos = 5;
export const maxReturnPhotoBytes = 5 * 1024 * 1024;
export const returnPhotoTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const maxReturnComment = 1000;

export type ReturnFieldError = { field: string; message: string };
export function validateReturn(input: {
  quantities: Record<string, number>; reason: string; comment: string; photos: File[]; packaging: boolean; eligibility: ReturnEligibility;
}): ReturnFieldError[] {
  const errors: ReturnFieldError[] = [];
  const picked = input.eligibility.items.filter((item) => (input.quantities[item.slug] ?? 0) > 0);
  if (!picked.length) errors.push({ field: "items", message: "Choose at least one item to return." });
  if (picked.some((item) => input.quantities[item.slug] > item.returnableQuantity)) {
    errors.push({ field: "items", message: "A quantity is higher than what can still be returned." });
  }
  if (!returnReasons.some((reason) => reason === input.reason)) errors.push({ field: "reason", message: "Choose a reason." });
  if (input.comment.trim().length > maxReturnComment) errors.push({ field: "comment", message: `Shorten your comment to ${maxReturnComment} characters or fewer.` });
  if (input.photos.length < 1) errors.push({ field: "photos", message: "Add at least one photo." });
  if (input.photos.length > maxReturnPhotos) errors.push({ field: "photos", message: `Attach at most ${maxReturnPhotos} photos.` });
  input.photos.forEach((photo, index) => {
    if (!returnPhotoTypes.some((type) => type === photo.type) || photo.size > maxReturnPhotoBytes) {
      errors.push({ field: "photos", message: `Photo ${index + 1} must be a JPEG, PNG or WebP image, 5 MB or smaller.` });
    }
  });
  if (!input.packaging) errors.push({ field: "packagingAcknowledged", message: "Confirm the part will go back in its original packaging." });
  return errors;
}

export async function submitReturn(orderId: string, data: FormData): Promise<CustomerReturn> {
  if (!isOrderId(orderId)) throw new AuthError("We can’t find that order.", 404);
  let response: Response;
  try {
    response = await fetchBrowserApi("returns.create", `/api/users/me/orders/${orderId}/returns`, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "X-Requested-With": "manly-storefront" }, body: data, signal: AbortSignal.timeout(70000),
    });
  } catch {
    throw new AuthError("We couldn’t confirm your return was sent. Check this order before sending it again.", 502);
  }
  const requestId = validRequestId(response.headers.get(REQUEST_ID_HEADER));
  const result: unknown = await response.json().catch(() => null);
  const body = result && typeof result === "object" ? result as Record<string, unknown> : {};
  if (!response.ok) {
    const fields = Array.isArray(body.errors) ? body.errors.flatMap((entry: unknown) => {
      const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
      return typeof item.field === "string" && typeof item.message === "string" ? [{ field: item.field, message: item.message }] : [];
    }) : [];
    const message = response.status === 413 ? "Each photo must be 5 MB or smaller."
      : response.status === 429 ? "You’ve sent several return requests recently. Try again later."
      : typeof body.message === "string" ? body.message : "We couldn’t send your return request. Try again.";
    throw new AuthError(message, response.status, fields, response.headers.get("retry-after"), requestId);
  }
  try {
    if (response.status !== 201 || body.success !== true || body.statusCode !== 201) throw new Error("Invalid response");
    return parseReturn(object(body.data).request);
  } catch {
    throw new AuthError("We couldn’t read the response. Check this order before sending it again.", 502, [], null, requestId);
  }
}
