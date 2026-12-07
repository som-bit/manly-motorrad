import { AuthError, requestApi } from "@/lib/auth-client";
import { logBrowserEvent } from "@/lib/browser-api";
import { parseCheckoutQuote, type CheckoutQuote } from "@/lib/customer-api";

export type CheckoutQuoteRetryReason = "api_error" | "invalid_response" | "address_removed";
type QuoteFailureReason = CheckoutQuoteRetryReason | "session_expired";
export type CheckoutQuoteResult =
  | { quote: CheckoutQuote; error?: never }
  | { quote?: never; error: QuoteFailureReason; status: number; requestId?: string; retryAfter?: string | null };

export async function requestCheckoutQuote(addressId: string, retryReason?: CheckoutQuoteRetryReason): Promise<CheckoutQuoteResult> {
  const outgoingId = globalThis.crypto?.randomUUID?.();
  const start = performance.now();
  let requestId = outgoingId;

  if (retryReason) logBrowserEvent("ui.checkout_quote_retry", outgoingId, { status: "loading", reason: retryReason });
  logBrowserEvent("ui.checkout_quote_requested", outgoingId, { status: "loading", reason: null });
  try {
    const response = await requestApi("checkout.quote", "/api/users/me/checkout/quote", "POST", { addressId }, undefined, outgoingId);
    requestId = response.requestId ?? outgoingId;
    const quote = parseCheckoutQuote(response.data);
    logBrowserEvent("ui.checkout_quote_completed", requestId, {
      status: quote.status, reason: quote.reason, durationMs: Math.round(performance.now() - start),
    });
    return { quote };
  } catch (error) {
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
      reason = status === 401 ? "session_expired" : addressNotFound ? "address_removed" : "api_error";
    }
    logBrowserEvent("ui.checkout_quote_completed", requestId, {
      status: "error", reason, durationMs: Math.round(performance.now() - start),
    });
    return { error: reason, status, requestId, retryAfter };
  }
}
