import { AuthError, requestApi, type ApiMethod } from "@/lib/api/client";
import { parseOrder, type OrderStatus, type OrderSummary } from "@/lib/api/customer";
import { couponRejections } from "@/lib/api/checkout";
import { isAcceptedRazorpayKey } from "@/lib/razorpay-mode";
import { isOrderId } from "@/lib/storefront-validation";

export const ordersPath = "/api/users/me/orders";
export const orderHref = (id: string) => "/orders/" + id;
export const orderStatusHref = (id: string) => orderHref(id) + "?check=payment";

export const fulfillmentStatuses = ["unfulfilled", "packed", "shipped", "delivered"] as const;
export type FulfillmentStatus = typeof fulfillmentStatuses[number];
type Fulfillment = {
  status: FulfillmentStatus; carrier: string | null; trackingNumber: string | null; updatedAt: string | null;
};
export type CustomerOrder = OrderSummary & { fulfillment?: Fulfillment };

function parseFulfillment(value: unknown): Fulfillment {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid fulfillment");
  const { status, carrier, trackingNumber, updatedAt } = value as Record<string, unknown>;
  const state = fulfillmentStatuses.find((entry) => entry === status);
  if (!state || (carrier !== null && typeof carrier !== "string") || (trackingNumber !== null && typeof trackingNumber !== "string")
    || (updatedAt !== null && (typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt))))) {
    throw new Error("Invalid fulfillment");
  }
  return { status: state, carrier, trackingNumber, updatedAt };
}

export function parseCustomerOrder(value: unknown): CustomerOrder {
  const order = parseOrder(value);
  const { fulfillment } = (value as { order: { fulfillment?: unknown } }).order;
  return fulfillment === undefined ? order : { ...order, fulfillment: parseFulfillment(fulfillment) };
}

export type RazorpayCheckout = {
  keyId: string; razorpayOrderId: string; amountPaise: number; currency: "INR";
};
export type RazorpayVerification = {
  razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string;
};

function parseCheckoutPayment(data: unknown): { order: CustomerOrder; razorpay: RazorpayCheckout } {
  const order = parseCustomerOrder(data);
  const razorpay = (data as { razorpay?: unknown }).razorpay;
  if (!razorpay || typeof razorpay !== "object" || Array.isArray(razorpay)) throw new Error("Invalid payment details");
  const { keyId, razorpayOrderId, amountPaise, currency } = razorpay as Record<string, unknown>;
  if (!isAcceptedRazorpayKey(keyId)
    || typeof razorpayOrderId !== "string" || !razorpayOrderId.trim() || razorpayOrderId.trim() !== razorpayOrderId
    || typeof amountPaise !== "number" || amountPaise !== order.totalPaise || currency !== "INR") {
    throw new Error("Invalid payment details");
  }
  return { order, razorpay: { keyId, razorpayOrderId, amountPaise, currency } };
}

const conflicts = [
  "quote_changed", "active_order_conflict", "empty_cart", "cart_unavailable", "insufficient_stock",
  "destination_not_serviceable", "shipping_not_configured", "pricing_not_configured",
  "payment_amount_unsupported", "order_not_cancelable", ...couponRejections,
] as const;
export type OrderConflict = typeof conflicts[number];

export function orderConflict(error: unknown) {
  if (!(error instanceof AuthError) || error.status !== 409) return {};
  const code = conflicts.find((value) => error.code === value || error.fields.some((field) => field.code === value));
  const orderId = code === "active_order_conflict"
    ? (isOrderId(error.orderId) ? error.orderId : undefined) ?? error.fields.find((field) => isOrderId(field.orderId)
      && (field.code === "active_order_conflict" || (error.code === code && field.code === undefined)))?.orderId
    : undefined;
  return { code, orderId };
}

export function safeOrderError(error: unknown, fallback: string) {
  const status = error instanceof AuthError ? error.status : 502;
  const message = status === 401 ? "Your session expired. Sign in again to continue." : fallback;
  return new AuthError(message, status, [], null, error instanceof AuthError ? error.requestId : undefined);
}

export function isActiveOrder(status: OrderStatus) {
  return status === "pending_payment" || status === "payment_processing";
}

export function isTemporaryOrderError(status: number) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

async function readResult<T>(
  operation: string, path: string, method: ApiMethod, parse: (data: unknown) => T,
  signal: AbortSignal | undefined, body?: object,
) {
  const result = await requestApi(operation, path, method, body, signal, globalThis.crypto?.randomUUID?.());
  try {
    return { data: parse(result.data), requestId: result.requestId };
  } catch {
    throw new AuthError("We couldn’t read the order response.", 502, [], null, result.requestId);
  }
}

export function startCheckoutPayment(
  body: {
    addressId: string; expectedTotalPaise: number; attemptKey: string; whatsappOptIn?: boolean;
    couponCode?: string; buyNow?: { slug: string; quantity: number };
  }, signal: AbortSignal,
) {
  return readResult("checkout.payment", "/api/users/me/checkout/payment", "POST", parseCheckoutPayment, signal, body);
}

function ownedOrder(order: CustomerOrder, id: string) {
  if (order.id.toLowerCase() !== id.toLowerCase()) throw new Error("Mismatched order");
  return order;
}

export function getOrder(id: string, signal: AbortSignal) {
  return readResult("orders.detail", ordersPath + "/" + id, "GET", (value) => ownedOrder(parseCustomerOrder(value), id), signal);
}

export function resumeOrder(id: string, signal: AbortSignal) {
  return readResult("orders.resume", ordersPath + "/" + id + "/resume", "POST", (value) => {
    const payment = parseCheckoutPayment(value);
    ownedOrder(payment.order, id);
    return payment;
  }, signal);
}

export function verifyOrderPayment(id: string, payload: RazorpayVerification, signal?: AbortSignal) {
  return readResult("orders.verify", ordersPath + "/" + id + "/verify", "POST", (value) => ownedOrder(parseCustomerOrder(value), id), signal, payload);
}

export function cancelOrder(id: string, signal: AbortSignal) {
  return readResult("orders.cancel", ordersPath + "/" + id + "/cancel", "POST", (value) => ownedOrder(parseCustomerOrder(value), id), signal);
}
