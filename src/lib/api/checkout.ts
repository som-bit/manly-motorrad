import { AuthError, requestApi } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { parseCheckoutQuote, type CheckoutQuote } from "@/lib/api/customer";

export type CheckoutQuoteRetryReason = "api_error" | "invalid_response" | "address_removed";
type QuoteFailureReason = CheckoutQuoteRetryReason | "session_expired" | "coupon_rejected";
export type CheckoutQuoteResult =
  | { quote: CheckoutQuote; error?: never }
  | { quote?: never; error: QuoteFailureReason; status: number; requestId?: string; retryAfter?: string | null; couponReason?: CouponRejection };

/** Optional extras for a quote or payment: a coupon code and a one-product "Buy now" purchase. */
export type CheckoutExtras = { couponCode?: string; buyNow?: { slug: string; quantity: number } };

export const couponRejections = [
  "coupon_invalid", "coupon_not_started", "coupon_expired", "coupon_exhausted", "coupon_already_used",
  "coupon_min_subtotal", "coupon_not_applicable",
] as const;
export type CouponRejection = typeof couponRejections[number];
export const couponRejectionMessages: Record<CouponRejection, string> = {
  coupon_invalid: "That code isn’t valid.",
  coupon_not_started: "That offer hasn’t started yet.",
  coupon_expired: "That offer has expired.",
  coupon_exhausted: "That offer has been fully claimed.",
  coupon_already_used: "You have already used that code.",
  coupon_min_subtotal: "Your parts subtotal is below the minimum for that code.",
  coupon_not_applicable: "That code doesn’t apply to the parts in this order.",
};
export function couponRejection(error: unknown): CouponRejection | undefined {
  if (!(error instanceof AuthError) || error.status !== 409) return undefined;
  return couponRejections.find((value) => error.code === value || error.fields.some(({ code }) => code === value));
}

export async function requestCheckoutQuote(
  addressId: string, retryReason?: CheckoutQuoteRetryReason, extras: CheckoutExtras = {},
): Promise<CheckoutQuoteResult> {
  const outgoingId = globalThis.crypto?.randomUUID?.();
  const start = performance.now();
  let requestId = outgoingId;

  if (retryReason) logBrowserEvent("ui.checkout_quote_retry", outgoingId, { status: "loading", reason: retryReason });
  logBrowserEvent("ui.checkout_quote_requested", outgoingId, { status: "loading", reason: null });
  try {
    const response = await requestApi("checkout.quote", "/api/users/me/checkout/quote", "POST", {
      addressId, ...(extras.couponCode ? { couponCode: extras.couponCode } : {}), ...(extras.buyNow ? { buyNow: extras.buyNow } : {}),
    }, undefined, outgoingId);
    requestId = response.requestId ?? outgoingId;
    const quote = parseCheckoutQuote(response.data);
    logBrowserEvent("ui.checkout_quote_completed", requestId, {
      status: quote.status, reason: quote.reason, durationMs: Math.round(performance.now() - start),
    });
    return { quote };
  } catch (error) {
    const rejected = couponRejection(error);
    let reason: QuoteFailureReason = "invalid_response";
    let status = 502;
    let retryAfter: string | null = null;
    if (error instanceof AuthError) {
      requestId = error.requestId ?? requestId;
      status = error.status;
      retryAfter = error.retryAfter;
      const addressNotFound = status === 404 && (
        error.code === "address_not_found" || error.fields.some(({ code }) => code === "address_not_found")
        || error.message === "Address not found"
      );
      reason = status === 401 ? "session_expired" : rejected ? "coupon_rejected" : addressNotFound ? "address_removed" : "api_error";
    }
    logBrowserEvent("ui.checkout_quote_completed", requestId, {
      status: "error", reason, durationMs: Math.round(performance.now() - start),
    });
    return { error: reason, status, requestId, retryAfter, ...(rejected ? { couponReason: rejected } : {}) };
  }
}
