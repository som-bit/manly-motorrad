import { AuthError, requestApi, type ApiMethod } from "@/lib/auth-client";
import { orderStatuses } from "@/lib/customer-api";
import { fulfillmentStatuses, parseCustomerOrder } from "@/lib/orders-api";
import { isOrderId, productSlugPattern } from "@/lib/storefront-validation";

export const ownerDashboardPath = "/api/owner/dashboard";
export const ownerOrdersPath = "/api/owner/orders";
export const ownerOrderHref = (id: string) => "/admin/orders/" + id;

function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid workshop response");
  return value as Record<string, unknown>;
}

function list<T>(value: unknown, parse: (entry: unknown) => T) {
  if (!Array.isArray(value)) throw new Error("Invalid workshop list");
  return value.map(parse);
}

function count(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("Invalid workshop count");
  return value;
}

function text(value: unknown) {
  if (typeof value !== "string") throw new Error("Invalid workshop text");
  return value;
}

function optionalText(value: unknown) {
  return value == null ? null : text(value);
}

function day(value: unknown) {
  const date = text(value);
  const midnight = new Date(date + "T00:00:00.000Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(midnight.getTime())
    || midnight.toISOString().slice(0, 10) !== date) throw new Error("Invalid dashboard date");
  return date;
}

function stockProduct(value: unknown) {
  const { id, slug, name, stock, availability, pricePaise } = record(value);
  if (!isOrderId(id) || typeof slug !== "string" || !productSlugPattern.test(slug) || slug !== slug.trim()) {
    throw new Error("Invalid stock product");
  }
  const state = (["in_stock", "out_of_stock", "made_to_order", "coming_soon"] as const).find((entry) => entry === availability);
  if (!state) throw new Error("Invalid stock availability");
  return { id, slug, name: text(name), stock: count(stock), availability: state, pricePaise: pricePaise === null ? null : count(pricePaise) };
}

export type StockProduct = ReturnType<typeof stockProduct>;

function recentOrder(value: unknown) {
  const order = record(value);
  const status = orderStatuses.find((entry) => entry === order.status);
  const fulfillmentStatus = fulfillmentStatuses.find((entry) => entry === order.fulfillmentStatus);
  const createdAt = text(order.createdAt);
  if (!isOrderId(order.id) || !status || !fulfillmentStatus || !Number.isFinite(Date.parse(createdAt))) throw new Error("Invalid recent order");
  return {
    id: order.id, status, fulfillmentStatus, createdAt,
    totalPaise: count(order.totalPaise), itemCount: count(order.itemCount),
    customerName: optionalText(order.customerName), city: optionalText(order.city),
  };
}

export function parseDashboard(value: unknown) {
  const data = record(value);
  const inventory = record(data.inventory);
  const sales = record(data.sales);
  if (sales.status !== "ready" && sales.status !== "unavailable") throw new Error("Invalid sales status");
  const ready = sales.status === "ready";
  return {
    inventory: {
      published: count(inventory.published), shelfUnits: count(inventory.shelfUnits),
      lowStock: count(inventory.lowStock), outOfStock: count(inventory.outOfStock), madeToOrder: count(inventory.madeToOrder),
    },
    activity: list(data.activity, (entry) => {
      const row = record(entry);
      return { date: day(row.date), productsAdded: count(row.productsAdded) };
    }),
    recentProducts: list(data.recentProducts, (entry) => {
      const row = record(entry);
      const slug = optionalText(row.slug);
      return {
        name: text(row.name), slug: slug && productSlugPattern.test(slug) && slug === slug.trim() ? slug : null,
        publicationState: text(row.publicationState), availability: optionalText(row.availability), stock: count(row.stock),
      };
    }),
    sales: sales.status === "ready" ? {
      status: "ready" as const, totalRevenuePaise: count(sales.totalRevenuePaise), paidOrdersCount: count(sales.paidOrdersCount),
      pendingPaymentCount: count(sales.pendingPaymentCount), awaitingFulfillmentCount: count(sales.awaitingFulfillmentCount),
      lowStockCount: count(sales.lowStockCount),
    } : { status: "unavailable" as const },
    salesSeries: !ready && data.salesSeries === undefined ? [] : list(data.salesSeries, (entry) => {
      const row = record(entry);
      return { date: day(row.date), revenuePaise: count(row.revenuePaise), ordersCount: count(row.ordersCount) };
    }),
    recentOrders: !ready && data.recentOrders === undefined ? [] : list(data.recentOrders, recentOrder),
    lowStockProducts: !ready && data.lowStockProducts === undefined ? [] : list(data.lowStockProducts, stockProduct),
  };
}

export type OwnerDashboard = ReturnType<typeof parseDashboard>;

function ownerOrder(value: unknown) {
  const row = record(value);
  return { ...parseCustomerOrder({ order: row }), customerName: optionalText(row.customerName), city: optionalText(row.city) };
}

export function parseOwnerOrders(value: unknown) {
  const data = record(value);
  if (data.nextCursor !== null && (typeof data.nextCursor !== "string" || !data.nextCursor.trim())) throw new Error("Invalid order cursor");
  return { orders: list(data.orders, ownerOrder), nextCursor: data.nextCursor };
}

function shippingAddress(value: unknown) {
  if (value == null) return null;
  const row = record(value);
  return {
    fullName: optionalText(row.fullName), phone: optionalText(row.phone), line1: optionalText(row.line1),
    line2: optionalText(row.line2), locality: optionalText(row.locality), landmark: optionalText(row.landmark),
    city: optionalText(row.city), state: optionalText(row.state), pincode: optionalText(row.pincode), country: optionalText(row.country),
  };
}

export function parseOwnerOrder(value: unknown) {
  const row = record(record(value).order);
  return { ...ownerOrder(row), shippingAddress: shippingAddress(row.shippingAddress) };
}

export type OwnerOrderDetail = ReturnType<typeof parseOwnerOrder>;

export function parseStockUpdate(value: unknown) {
  return stockProduct(record(value).product);
}

/**
 * Price/stock saves from the product editor: drafts have no slug or availability yet (both nullable
 * in StockProduct), so only the saved product's id is checked; the editor re-reads the full product.
 */
export function parseSavedProductId(value: unknown) {
  const { id } = record(record(value).product);
  if (!isOrderId(id)) throw new Error("Invalid saved product");
  return id;
}

export async function ownerRequest<T>(
  operation: string, path: string, parse: (value: unknown) => T, signal: AbortSignal, body?: object, method?: ApiMethod,
) {
  const result = await requestApi(operation, path, method ?? (body === undefined ? "GET" : "PATCH"), body, signal, globalThis.crypto?.randomUUID?.());
  try {
    return parse(result.data);
  } catch {
    throw new AuthError("We couldn’t read the workshop response.", 502, [], null, result.requestId);
  }
}

export function hasOwnerConflict(error: unknown, code: string) {
  return error instanceof AuthError && error.status === 409
    && (error.code === code || error.fields.some((field) => field.code === code));
}

export function ownerFeedback(error: unknown, message: string) {
  const status = error instanceof AuthError ? error.status : 502;
  return new AuthError(status === 401 ? "Your session expired. Sign in to continue."
    : status === 403 ? "This action is available only to the workshop owner." : message,
  status, [], null, error instanceof AuthError ? error.requestId : undefined);
}
