import type { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse, isSameOrigin } from "@/lib/api/proxy";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { isOrderId } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Photo uploads: the backend's 4 MiB limit plus room for the multipart envelope.
const maxUploadBytes = 4 * 1024 * 1024 + 64 * 1024;
const isImageId = (value: unknown) => isOrderId(value) || value === "legacy";

function productOperation(action: string | undefined, sub: string | undefined, method: string) {
  if (sub !== undefined && action !== "images") return null;
  if (action === undefined) {
    if (method === "GET") return "owner.products.detail";
    if (method === "PATCH") return "owner.products.edit";
    if (method === "DELETE") return "owner.products.archive";
    return null;
  }
  if (action === "publication" && method === "PATCH") return "owner.products.publication";
  if (action === "stock" && method === "PATCH") return "owner.stock";
  if (action === "price" && method === "PATCH") return "owner.products.price";
  if (action === "images") {
    if (sub === undefined && method === "POST") return "owner.images.add";
    if (sub === "order" && method === "PUT") return "owner.images.order";
    if (isImageId(sub) && method === "DELETE") return "owner.images.delete";
  }
  return null;
}

// Workshop screens: [method, resource, sub-path under the id (empty for the record itself), operation].
// Every id segment must be a 24-character hex id; list routes take a query string only.
const workshopRoutes: [string, string, string, string][] = [
  ["GET", "enquiries", "", "owner.enquiries.detail"],
  ["GET", "enquiries", "photos/*", "owner.enquiries.photo"],
  ["POST", "enquiries", "notes", "owner.enquiries.note"],
  ["POST", "enquiries", "close", "owner.enquiries.close"],
  ["POST", "enquiries", "quotes", "owner.enquiries.quote"],
  ["GET", "custom-orders", "", "owner.custom_orders.detail"],
  ["PATCH", "custom-orders", "status", "owner.custom_orders.status"],
  ["POST", "custom-orders", "notes", "owner.custom_orders.note"],
  ["POST", "custom-orders", "cancel", "owner.custom_orders.cancel"],
  ["GET", "custom-orders", "invoice", "owner.custom_orders.invoice"],
  ["GET", "custom-orders", "invoice/pdf", "owner.custom_orders.invoice_pdf"],
  ["GET", "custom-orders", "packing-slip", "owner.custom_orders.packing_slip"],
  ["GET", "orders", "invoice", "owner.orders.invoice"],
  ["GET", "orders", "invoice/pdf", "owner.orders.invoice_pdf"],
  ["GET", "orders", "packing-slip", "owner.orders.packing_slip"],
  ["GET", "after-sales", "", "owner.after_sales.detail"],
  ["GET", "after-sales", "photos/*", "owner.after_sales.photo"],
  ["POST", "after-sales", "decision", "owner.after_sales.decision"],
  ["POST", "after-sales", "receive", "owner.after_sales.receive"],
  ["POST", "after-sales", "complete", "owner.after_sales.complete"],
  ["PATCH", "refunds", "", "owner.refunds.update"],
  ["PATCH", "reviews", "", "owner.reviews.moderate"],
];
const workshopLists: [string, string, string][] = [
  ["GET", "enquiries", "owner.enquiries.list"], ["GET", "custom-orders", "owner.custom_orders.list"],
  ["GET", "invoices", "owner.invoices.list"], ["GET", "after-sales", "owner.after_sales.list"],
  ["GET", "refunds", "owner.refunds.list"], ["POST", "refunds", "owner.refunds.create"], ["GET", "reviews", "owner.reviews.list"],
];

function workshopOperation(resource: string, id: string | undefined, rest: string[], method: string) {
  if (id === undefined) return workshopLists.find(([verb, name]) => verb === method && name === resource)?.[2] ?? null;
  if (!isOrderId(id)) return null;
  const sub = rest.join("/");
  const match = workshopRoutes.find(([verb, name, tail]) => verb === method && name === resource
    && (tail.endsWith("/*") ? rest.length === tail.split("/").length && sub.startsWith(tail.slice(0, -1)) && isOrderId(rest[rest.length - 1]) : tail === sub));
  return match?.[3] ?? null;
}

function operationFor(path: string, method: string) {
  const prefix = "/api/owner/";
  if (!path.startsWith(prefix)) return null;
  const [resource, id, action, sub, ...extra] = path.slice(prefix.length).split("/");
  if (["enquiries", "custom-orders", "invoices", "after-sales", "refunds", "reviews"].includes(resource)
    || (["orders"].includes(resource) && action !== undefined && action !== "fulfillment")) {
    return workshopOperation(resource, id, [action, sub, ...extra].filter((part): part is string => part !== undefined), method);
  }
  if (resource === "reports") {
    const reports: Record<string, string> = { "sales-summary": "summary", "top-products": "top_products", "orders.csv": "orders_csv" };
    return method === "GET" && id !== undefined && action === undefined && sub === undefined && extra.length === 0 && id in reports
      && Object.hasOwn(reports, id) ? "owner.reports." + reports[id] : null;
  }
  if (resource === "site-content") return method === "PUT" && id === undefined ? "owner.site_content.update" : null;
  if (extra.length) return null;
  if (id === undefined) {
    if (method === "GET" && resource === "dashboard") return "owner.dashboard";
    if (method === "GET" && resource === "orders") return "owner.orders.list";
    if (method === "GET" && resource === "products") return "owner.products.list";
    if (method === "POST" && resource === "products") return "owner.products.create";
    if (method === "GET" && resource === "coupons") return "owner.coupons.list";
    if (method === "POST" && resource === "coupons") return "owner.coupons.create";
    if (method === "GET" && resource === "settings") return "owner.settings.read";
    if (method === "PATCH" && resource === "settings") return "owner.settings.update";
    return null;
  }
  if (!isOrderId(id)) return null;
  if (resource === "products") return productOperation(action, sub, method);
  if (resource === "coupons") {
    if (action !== undefined || sub !== undefined) return null;
    if (method === "GET") return "owner.coupons.detail";
    if (method === "PATCH") return "owner.coupons.update";
    if (method === "DELETE") return "owner.coupons.delete";
    return null;
  }
  if (sub !== undefined) return null;
  if (resource === "orders" && action === undefined && method === "GET") return "owner.orders.detail";
  if (resource === "orders" && action === "fulfillment" && method === "PATCH") return "owner.fulfillment";
  return null;
}

// Reads a photo upload, refusing anything over the cap without buffering it all.
async function cappedBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxUploadBytes) { await reader.cancel(); return "too-large" as const; }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

async function forward(request: NextRequest) {
  const operation = operationFor(request.nextUrl.pathname, request.method);
  const trace = startRequestTrace(operation ?? "owner.unknown", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    return trace.reply(Response.json({ success: false, statusCode: status, message, errors: [] },
      { status, headers: { "Cache-Control": "no-store" } }), status === 502 ? "unavailable" : undefined);
  }
  if (!operation) return failure(404, "Not found");
  if (request.method !== "GET" && (!isSameOrigin(request)
    || request.headers.get("x-requested-with") !== "manly-storefront")) return failure(403, "Request is not allowed");

  const upload = operation === "owner.images.add";
  if (upload) {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) return failure(415, "Use multipart/form-data");
    if (Number(request.headers.get("content-length")) > maxUploadBytes) return failure(413, "Photo must be 4 MiB or smaller");
  }

  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) return failure(502, "Workshop service unavailable");
    let body: ArrayBuffer | Buffer | undefined;
    if (upload) {
      const read = await cappedBody(request);
      if (read === null) return failure(400, "Invalid photo upload");
      if (read === "too-large") return failure(413, "Photo must be 4 MiB or smaller");
      body = read;
    } else if (request.body !== null) {
      body = await request.arrayBuffer();
    }
    const upstream = await fetch(new URL(request.nextUrl.pathname + request.nextUrl.search, origin), {
      method: request.method,
      headers: forwardedApiHeaders(request, trace.requestId),
      body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(upload ? 45000 : 8000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "Workshop service unavailable");
  }
}

export { forward as GET, forward as PATCH, forward as POST, forward as PUT, forward as DELETE };
