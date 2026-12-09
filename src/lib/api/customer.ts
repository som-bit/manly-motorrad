import { AuthError } from "@/lib/api/client";
import { addressIdPattern, isOrderId, pincodePattern, productSlugPattern } from "@/lib/storefront-validation";

const savedPincodePattern = new RegExp("^" + pincodePattern + "$");

export const wishlistPath = "/api/users/me/wishlist";
export const cartPath = "/api/users/me/cart";
// Signed-out cart, identified by an httpOnly cookie and merged into the account cart at sign-in.
export const guestCartPath = "/api/cart";
export const addressesPath = "/api/users/me/addresses";
export const checkoutAddressManager = "/account?from=checkout#saved-addresses-title";

export type AddressInput = {
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  locality: string;
  cityOrDistrict: string;
  stateOrUnionTerritory: string;
  pincode: string;
};
export type SavedAddress = AddressInput & { id: string; country: string; isDefault: boolean };
export type ProductSummary = {
  slug: string;
  name: string | null;
  imageUrl: string | null;
  availability: string | null;
  pricePaise: number | null;
  currency: string | null;
};
export type CartItem = {
  product: ProductSummary;
  quantity: number;
  status: "available" | "unavailable";
  reason: string | null;
  lineTotalPaise: number | null;
};
type ReviewInput = { rating: number; comment: string };
type Review = Omit<ReviewInput, "comment"> & {
  id: string; authorName: string | null; comment: string | null; createdAt: string; updatedAt: string;
};

function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid API object");
  return value as Record<string, unknown>;
}
function list<T>(value: unknown, parse: (entry: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error("Invalid API list");
  return value.map(parse);
}
function string(value: unknown) {
  if (typeof value !== "string") throw new Error("Invalid API text");
  return value;
}
function nullableString(value: unknown) {
  return value == null ? null : string(value);
}
function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error("Invalid API number");
  }
  return value;
}
export function parseAddresses(value: unknown) {
  return list(object(value).addresses, (entry): SavedAddress => {
    const address = object(entry);
    const id = string(address.id);
    if (!addressIdPattern.test(id) || typeof address.isDefault !== "boolean") throw new Error("Invalid saved address");
    const pincode = string(address.pincode);
    if (!savedPincodePattern.test(pincode)) throw new Error("Invalid saved PIN");
    return {
      id, isDefault: address.isDefault, pincode,
      recipientName: string(address.recipientName), phone: string(address.phone),
      addressLine1: string(address.addressLine1), locality: string(address.locality),
      cityOrDistrict: string(address.cityOrDistrict), stateOrUnionTerritory: string(address.stateOrUnionTerritory),
      country: nullableString(address.country) ?? "India",
      label: nullableString(address.label) ?? "", addressLine2: nullableString(address.addressLine2) ?? "",
      landmark: nullableString(address.landmark) ?? "",
    };
  });
}
function parseProduct(value: unknown): ProductSummary {
  const product = object(value);
  const slug = string(product.slug);
  if (!productSlugPattern.test(slug)) throw new Error("Invalid saved product");
  return {
    slug, name: nullableString(product.name), imageUrl: nullableString(product.imageUrl),
    availability: nullableString(product.availability), currency: nullableString(product.currency),
    pricePaise: product.pricePaise == null ? null : integer(product.pricePaise),
  };
}
export function parseWishlist(value: unknown) {
  return list(object(value).items, parseProduct);
}
export function parseCart(value: unknown) {
  const cart = object(value);
  const items = list(cart.items, (entry): CartItem => {
    const line = object(entry);
    if (line.status !== "available" && line.status !== "unavailable") throw new Error("Invalid cart status");
    return {
      product: parseProduct(line.product), quantity: integer(line.quantity, 1, 99), status: line.status,
      reason: nullableString(line.reason), lineTotalPaise: line.lineTotalPaise == null ? null : integer(line.lineTotalPaise),
    };
  });
  if (cart.currency !== "INR") throw new Error("Invalid cart currency");
  return { items, subtotalPaise: integer(cart.subtotalPaise), currency: cart.currency };
}

const checkoutQuoteReasons = [
  "empty_cart", "cart_unavailable", "shipping_not_configured", "pricing_not_configured", "destination_not_serviceable",
] as const;
const checkoutQuoteFields = ["status", "reason", "currency", "subtotalPaise", "shippingPaise", "totalPaise"];
export type CheckoutQuoteReason = typeof checkoutQuoteReasons[number];
export type AppliedCoupon = { code: string; kind: "percent" | "fixed"; value: number; description: string | null };
export type CheckoutQuote = { currency: "INR"; subtotalPaise: number; discountPaise: number; coupon: AppliedCoupon | null } & (
  | { status: "quoted"; reason: null; shippingPaise: number; totalPaise: number }
  | { status: "unavailable"; reason: CheckoutQuoteReason; shippingPaise: null; totalPaise: null }
);

export function parseCheckoutQuote(value: unknown): CheckoutQuote {
  const quote = object(value);
  const keys = Object.keys(quote);
  const currentFormat = keys.length === 8 && keys.includes("discountPaise") && keys.includes("coupon");
  if ((!currentFormat && keys.length !== 6) || !checkoutQuoteFields.every((field) => keys.includes(field))
    || quote.currency !== "INR") throw new Error("Invalid checkout quote");
  let discountPaise = 0;
  let appliedCoupon: AppliedCoupon | null = null;
  if (currentFormat) {
    discountPaise = integer(quote.discountPaise);
    if (quote.coupon !== null) {
      const coupon = object(quote.coupon);
      if (Object.keys(coupon).length !== 4 || typeof coupon.code !== "string"
        || (coupon.kind !== "percent" && coupon.kind !== "fixed")
        || (coupon.description !== null && typeof coupon.description !== "string")) {
        throw new Error("Invalid checkout coupon");
      }
      appliedCoupon = {
        code: coupon.code, kind: coupon.kind, value: integer(coupon.value, 1, coupon.kind === "percent" ? 100 : Number.MAX_SAFE_INTEGER),
        description: coupon.description,
      };
    }
  }
  const subtotalPaise = integer(quote.subtotalPaise);
  if (quote.status === "quoted" && quote.reason === null) {
    return {
      status: "quoted", reason: null, currency: "INR", subtotalPaise, discountPaise, coupon: appliedCoupon,
      shippingPaise: integer(quote.shippingPaise), totalPaise: integer(quote.totalPaise),
    };
  }
  if (quote.status === "unavailable" && quote.shippingPaise === null && quote.totalPaise === null) {
    const reason = checkoutQuoteReasons.find((code) => code === quote.reason);
    if (reason) return { status: "unavailable", reason, currency: "INR", subtotalPaise, discountPaise, coupon: appliedCoupon, shippingPaise: null, totalPaise: null };
  }
  throw new Error("Invalid checkout quote");
}

export const orderStatuses = ["pending_payment", "payment_processing", "paid", "canceled"] as const;
export type OrderStatus = typeof orderStatuses[number];
export type OrderSummary = {
  id: string; status: OrderStatus; currency: "INR"; createdAt: string;
  subtotalPaise: number; shippingPaise: number; totalPaise: number;
  /** Coupon discount on the parts subtotal; 0 and null without a coupon. */
  discountPaise: number; couponCode: string | null;
  items: { name: string; slug: string; quantity: number; unitPricePaise: number }[];
};

function parseOrderSummary(value: unknown): OrderSummary {
  const order = object(value);
  const status = orderStatuses.find((entry) => entry === order.status);
  const createdAt = string(order.createdAt);
  const date = createdAt.slice(0, 10);
  const midnight = new Date(date + "T00:00:00.000Z");
  if (!isOrderId(order.id) || !status || order.currency !== "INR"
    || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(createdAt)
    || createdAt.trim() !== createdAt || !Number.isFinite(Date.parse(createdAt))
    || !Number.isFinite(midnight.getTime()) || !midnight.toISOString().startsWith(date + "T")) {
    throw new Error("Invalid order");
  }
  return {
    id: order.id, status, createdAt, currency: order.currency,
    subtotalPaise: integer(order.subtotalPaise), shippingPaise: integer(order.shippingPaise), totalPaise: integer(order.totalPaise),
    discountPaise: order.discountPaise == null ? 0 : integer(order.discountPaise), couponCode: nullableString(order.couponCode),
    items: list(order.items, (entry) => {
      const item = object(entry);
      const name = string(item.name);
      const slug = string(item.slug);
      if (!name.trim() || slug.trim() !== slug || !productSlugPattern.test(slug)) throw new Error("Invalid order item");
      return { name, slug, quantity: integer(item.quantity, 1), unitPricePaise: integer(item.unitPricePaise) };
    }),
  };
}

export function parseOrders(value: unknown) {
  return list(object(value).orders, parseOrderSummary);
}

export function parseOrder(value: unknown) {
  return parseOrderSummary(object(value).order);
}

export function cartBlockMessage(reason: string | null) {
  switch (reason) {
    case "product_unavailable": return "This part is no longer available.";
    case "not_in_stock": return "This part is out of stock.";
    case "price_unavailable": return "A price is currently unavailable for this part.";
    case "insufficient_stock": return "There isn’t enough stock for this quantity.";
    default: return "This part is currently unavailable.";
  }
}

export function cartWriteError(error?: AuthError) {
  const code = error?.fields.find(({ code }) =>
    code === "insufficient_stock" || code === "not_in_stock" || code === "price_unavailable" || code === "product_unavailable"
  )?.code;
  if (!error || !code) return error;
  return new AuthError(cartBlockMessage(code), error.status, [], error.retryAfter, error.requestId);
}

function parseReview(value: unknown): Review {
  const review = object(value);
  return {
    id: string(review.id), authorName: review.authorName === null ? null : string(review.authorName),
    rating: integer(review.rating, 1, 5), comment: nullableString(review.comment),
    createdAt: string(review.createdAt), updatedAt: string(review.updatedAt),
  };
}
export function parseOwnReview(value: unknown) {
  const { review } = object(value);
  if (review === null) return null;
  const own = object(review);
  return { rating: integer(own.rating, 1, 5), comment: nullableString(own.comment) };
}
export function parsePublicReviews(value: unknown) {
  const data = object(value);
  const summary = object(data.summary);
  const pagination = object(data.pagination);
  const averageRating = summary.averageRating;
  if (averageRating !== null && (typeof averageRating !== "number" || !Number.isFinite(averageRating)
    || averageRating < 1 || averageRating > 5)) throw new Error("Invalid rating average");
  return {
    reviews: list(data.reviews, parseReview),
    summary: { averageRating, reviewCount: integer(summary.reviewCount) },
    pagination: {
      page: integer(pagination.page, 1), limit: integer(pagination.limit, 1),
      total: integer(pagination.total), totalPages: integer(pagination.totalPages),
    },
  };
}

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export function formatPaise(paise: number) {
  const remainder = paise % 100;
  const wholeRupees = (paise - remainder) / 100;
  return rupees.formatToParts(wholeRupees).map(({ type, value }) =>
    type === "fraction" ? String(remainder).padStart(2, "0") : value
  ).join("");
}
