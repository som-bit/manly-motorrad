import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse } from "@/lib/api-proxy";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { addressIdPattern, isOrderId, productSlugPattern } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
function operationFor(endpoint: string, method: string) {
  if (endpoint === "me" && (method === "GET" || method === "PATCH")) return "auth.me";
  if (endpoint === "me/checkout/quote" && method === "POST") return "checkout.quote";
  if (endpoint === "me/checkout/payment" && method === "POST") return "checkout.payment";
  if (method === "POST" && ["register", "login", "logout", "forgot-password", "reset-password", "change-password"].includes(endpoint)) {
    return "auth." + endpoint;
  }

  const [scope, resource, id, action, ...extra] = endpoint.split("/");
  if (scope !== "me" || extra.length) return null;
  if (resource === "orders") {
    if (id === undefined && method === "GET") return "orders.list";
    if (!isOrderId(id)) return null;
    if (action === undefined && method === "GET") return "orders.detail";
    if (method === "POST" && action === "verify") return "orders.verify";
    if (method === "POST" && (action === "resume" || action === "cancel")) return "orders." + action;
    return null;
  }
  if (resource === "addresses") {
    if (id === undefined) {
      if (method === "GET") return "account.addresses.list";
      if (method === "POST") return "account.addresses.save";
    } else if (addressIdPattern.test(id)) {
      if (action === "default" && method === "PUT") return "account.addresses.default";
      if (action === undefined && method === "PATCH") return "account.addresses.save";
      if (action === undefined && method === "DELETE") return "account.addresses.remove";
    }
    return null;
  }
  if (action !== undefined) return null;
  if (resource === "wishlist" || resource === "cart") {
    if (id === undefined && method === "GET") return resource + ".list";
    if (id && productSlugPattern.test(id) && (method === "PUT" || method === "DELETE")) return resource + ".update";
  }
  if (resource === "reviews" && id && productSlugPattern.test(id)) {
    if (method === "GET") return "catalog.review.mine";
    if (method === "PUT") return "catalog.review.save";
    if (method === "DELETE") return "catalog.review.remove";
  }
  return null;
}

async function forward(request: NextRequest) {
  const endpoint = request.nextUrl.pathname.slice("/api/users/".length);
  const operation = operationFor(endpoint, request.method);
  const trace = startRequestTrace(operation ?? "auth.unknown", request.headers.get(REQUEST_ID_HEADER));
  if (!operation) {
    return trace.reply(new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } }));
  }
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL(request.nextUrl.pathname + request.nextUrl.search, origin), {
      method: request.method,
      headers: forwardedApiHeaders(request, trace.requestId),
      body: request.body === null ? undefined : await request.arrayBuffer(),
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return trace.reply(Response.json({ success: false, statusCode: 502, message: "Account service unavailable", errors: [] }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    }), "unavailable");
  }
}
export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
