import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import type { CheckoutQuoteReason, OrderStatus } from "@/lib/api/customer";
import type { OrderConflict } from "@/lib/api/orders";

type BrowserEvent = "ui.route_retry" | "ui.catalog_retry" | "ui.catalog_filter_apply"
  | "address.save_attempt" | "cart.quantity_update" | "ui.retry"
  | "ui.checkout_quote_requested" | "ui.checkout_quote_completed" | "ui.checkout_quote_retry"
  | "ui.checkout_payment_started" | "ui.checkout_payment_conflict" | "ui.checkout_payment_error"
  | "ui.razorpay_modal_opened" | "ui.razorpay_payment_verified" | "ui.razorpay_payment_failed"
  | "ui.razorpay_modal_dismissed" | "ui.order_status_polled" | "ui.order_canceled"
  | "ui.return_submitted" | "ui.enquiry_submitted" | "ui.enquiry_quote_decided" | "ui.enquiry_withdrawn"
  | "ui.custom_order_payment_started" | "ui.custom_order_payment_verified" | "ui.custom_order_status_polled";

type CheckoutLogDetails = {
  status: "loading" | "quoted" | "unavailable" | "error";
  reason: CheckoutQuoteReason | "session_expired" | "address_removed" | "invalid_response" | "api_error" | "coupon_rejected" | null;
  durationMs?: number;
};

type PaymentLogDetails = {
  status: OrderStatus | "opened" | "dismissed" | "error" | "conflict";
  reason?: OrderConflict | "api_error" | "payment_declined" | "script_unavailable" | "invalid_callback";
};

export function logBrowserEvent(event: BrowserEvent, requestId?: string, details?: CheckoutLogDetails | PaymentLogDetails) {
  if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_MANLY_DEBUG === "1") {
    const id = validRequestId(requestId);
    console.debug("[manly storefront]", { event, ...(id && { requestId: id }), ...details });
  }
}

export async function fetchBrowserApi(operation: string, path: string, options: RequestInit) {
  if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_MANLY_DEBUG !== "1") {
    return fetch(path, options);
  }
  const start = performance.now();
  let response: Response | undefined;
  try {
    response = await fetch(path, options);
    return response;
  } finally {
    console.debug("[manly storefront]", {
      event: "api.request",
      operation,
      requestId: validRequestId(response?.headers.get(REQUEST_ID_HEADER)),
      status: response?.status,
      outcome: response ? "response" : "unavailable",
      durationMs: Math.round(performance.now() - start),
    });
  }
}
