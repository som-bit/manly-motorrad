import type { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse } from "@/lib/api-proxy";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { isOrderId } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function operationFor(path: string, method: string) {
  const prefix = "/api/owner/";
  if (!path.startsWith(prefix)) return null;
  const [resource, id, action, ...extra] = path.slice(prefix.length).split("/");
  if (extra.length) return null;
  if (method === "GET" && id === undefined) {
    if (resource === "dashboard") return "owner.dashboard";
    if (resource === "orders") return "owner.orders.list";
  }
  if (!isOrderId(id)) return null;
  if (resource === "orders" && action === undefined && method === "GET") return "owner.orders.detail";
  if (resource === "orders" && action === "fulfillment" && method === "PATCH") return "owner.fulfillment";
  if (resource === "products" && action === "stock" && method === "PATCH") return "owner.stock";
  return null;
}

async function forward(request: NextRequest) {
  const operation = operationFor(request.nextUrl.pathname, request.method);
  const trace = startRequestTrace(operation ?? "owner.unknown", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    return trace.reply(Response.json({ success: false, statusCode: status, message, errors: [] },
      { status, headers: { "Cache-Control": "no-store" } }), status === 502 ? "unavailable" : undefined);
  }
  if (!operation) return failure(404, "Not found");
  if (request.method === "PATCH" && (request.headers.get("origin") !== request.nextUrl.origin
    || request.headers.get("x-requested-with") !== "manly-storefront")) return failure(403, "Request is not allowed");

  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) return failure(502, "Workshop service unavailable");
    const upstream = await fetch(new URL(request.nextUrl.pathname + request.nextUrl.search, origin), {
      method: request.method,
      headers: forwardedApiHeaders(request, trace.requestId),
      body: request.body === null ? undefined : await request.arrayBuffer(),
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "Workshop service unavailable");
  }
}

export { forward as GET, forward as PATCH };
