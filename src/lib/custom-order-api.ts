import { AuthError, requestApi, type ApiMethod } from "@/lib/auth-client";
import {
  dateTime, finishes, id, integer, list, nullableDateTime, nullableText, object, oneOf, parseBike, parseLeadTime, text,
  type Bike, type Finish, type LeadTime,
} from "@/lib/enquiry-api";
import type { RazorpayCheckout, RazorpayVerification } from "@/lib/orders-api";
import { isAcceptedRazorpayKey } from "@/lib/razorpay-mode";

export const customOrdersPath = "/api/users/me/custom-orders";
export const customOrderHref = (orderId: string) => "/custom-orders/" + orderId;

export const customOrderStatuses = [
  "awaiting_advance", "accepted", "in_production", "quality_check", "ready_for_dispatch", "shipped", "delivered", "canceled",
] as const;
export const paymentStageStatuses = ["not_required", "unpaid", "processing", "paid"] as const;
export const paymentStages = ["advance", "balance"] as const;
export type CustomOrderStatus = typeof customOrderStatuses[number];
export type PaymentStageStatus = typeof paymentStageStatuses[number];
export type PaymentStage = typeof paymentStages[number];

export type CustomOrderPayment = { amountPaise: number; status: PaymentStageStatus; paidAt: string | null };
export type DeliveryAddress = Record<
  "fullName" | "phone" | "line1" | "line2" | "locality" | "landmark" | "city" | "state" | "pincode" | "country", string | null
>;
export type Shipment = { carrier: string | null; trackingNumber: string | null; shippedAt: string | null; deliveredAt: string | null };
export type CustomOrder = {
  id: string; enquiryId: string; quoteId: string; status: CustomOrderStatus; bike: Bike; part: string; finish: Finish;
  finishNote: string | null; specs: string; pricePaise: number; leadTime: LeadTime; paymentTerms: string | null;
  deliveryAddress: DeliveryAddress | null; payments: Record<PaymentStage, CustomOrderPayment>;
  shipment: Shipment | null; createdAt: string; updatedAt: string;
};

const addressKeys = ["fullName", "phone", "line1", "line2", "locality", "landmark", "city", "state", "pincode", "country"] as const;

function parsePayment(value: unknown): CustomOrderPayment {
  const payment = object(value);
  return { amountPaise: integer(payment.amountPaise), status: oneOf(paymentStageStatuses, payment.status), paidAt: nullableDateTime(payment.paidAt) };
}

function parseAddress(value: unknown): DeliveryAddress | null {
  if (value === null) return null;
  const address = object(value);
  return Object.fromEntries(addressKeys.map((key) => [key, nullableText(address[key], 300)])) as DeliveryAddress;
}

// The live API also returns a shipment block that docs/openapi.json does not list yet; it is optional here.
function parseShipment(value: unknown): Shipment | null {
  if (value === null || value === undefined) return null;
  const shipment = object(value);
  return {
    carrier: nullableText(shipment.carrier, 200), trackingNumber: nullableText(shipment.trackingNumber, 200),
    shippedAt: nullableDateTime(shipment.shippedAt), deliveredAt: nullableDateTime(shipment.deliveredAt),
  };
}

function parseCustomOrderValue(value: unknown): CustomOrder {
  const order = object(value);
  if (order.currency !== "INR" || order.shippingIncluded !== true) throw new Error("Invalid custom order");
  const payments = object(order.payments);
  return {
    id: id(order.id), enquiryId: id(order.enquiryId), quoteId: id(order.quoteId), status: oneOf(customOrderStatuses, order.status),
    bike: parseBike(order.bike), part: text(order.part, 120), finish: oneOf(finishes, order.finish),
    finishNote: nullableText(order.finishNote, 200), specs: text(order.specs), pricePaise: integer(order.pricePaise, 1),
    leadTime: parseLeadTime(order.leadTime), paymentTerms: nullableText(order.paymentTerms, 500),
    deliveryAddress: parseAddress(order.deliveryAddress),
    payments: { advance: parsePayment(payments.advance), balance: parsePayment(payments.balance) },
    shipment: parseShipment(order.shipment), createdAt: dateTime(order.createdAt), updatedAt: dateTime(order.updatedAt),
  };
}

export function parseCustomOrder(value: unknown) {
  return parseCustomOrderValue(object(value).customOrder);
}
export function parseCustomOrders(value: unknown) {
  return list(object(value).customOrders, parseCustomOrderValue, 50);
}

function parseStageCheckout(value: unknown, order: CustomOrder, stage: PaymentStage): RazorpayCheckout | null {
  if (value === null) return null;
  const { keyId, razorpayOrderId, amountPaise, currency, stage: returnedStage } = object(value);
  if (!isAcceptedRazorpayKey(keyId) || typeof razorpayOrderId !== "string"
    || !/^order_[A-Za-z0-9_-]+$/.test(razorpayOrderId) || currency !== "INR" || returnedStage !== stage
    || amountPaise !== order.payments[stage].amountPaise) throw new Error("Invalid payment details");
  return { keyId, razorpayOrderId, amountPaise, currency };
}

async function call<T>(operation: string, path: string, method: ApiMethod, parse: (data: unknown) => T, signal?: AbortSignal, body?: object) {
  const result = await requestApi(operation, path, method, body, signal, globalThis.crypto?.randomUUID?.());
  try {
    return { data: parse(result.data), requestId: result.requestId };
  } catch {
    throw new AuthError("We couldn’t read the order response.", 502, [], null, result.requestId);
  }
}

function owned(order: CustomOrder, orderId: string) {
  if (order.id.toLowerCase() !== orderId.toLowerCase()) throw new Error("Mismatched order");
  return order;
}

export function getCustomOrder(orderId: string, signal?: AbortSignal) {
  return call("customOrders.detail", `${customOrdersPath}/${orderId}`, "GET", (data) => owned(parseCustomOrder(data), orderId), signal);
}

export function resumeCustomOrderPayment(orderId: string, stage: PaymentStage, signal?: AbortSignal) {
  return call("customOrders.payment.resume", `${customOrdersPath}/${orderId}/payments/${stage}/resume`, "POST", (data) => {
    const order = owned(parseCustomOrder(data), orderId);
    return { order, razorpay: parseStageCheckout(object(data).razorpay, order, stage) };
  }, signal);
}

export function verifyCustomOrderPayment(orderId: string, stage: PaymentStage, payload: RazorpayVerification, signal?: AbortSignal) {
  return call("customOrders.payment.verify", `${customOrdersPath}/${orderId}/payments/${stage}/verify`, "POST",
    (data) => owned(parseCustomOrder(data), orderId), signal, payload);
}

export const customOrderConflictMessages: Record<string, string> = {
  order_canceled: "This custom order was canceled, so it can’t take payment.",
  advance_unpaid: "Pay the advance before the balance.",
};
