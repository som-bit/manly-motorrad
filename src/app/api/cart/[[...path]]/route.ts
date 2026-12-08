import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse, isAllowedWrite } from "@/lib/api-proxy";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { productSlugPattern } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Guest cart allowlist: GET /api/cart and PUT/DELETE /api/cart/:slug only.
function operationFor(slug: string | undefined, extra: number, method: string) {
  if (extra) return null;
  if (slug === undefined) return method === "GET" ? "guest_cart.list" : null;
  if (productSlugPattern.test(slug) && (method === "PUT" || method === "DELETE")) return "guest_cart.update";
  return null;
}

async function forward(request: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const [slug, ...extra] = (await params).path ?? [];
  const operation = operationFor(slug, extra.length, request.method);
  const trace = startRequestTrace(operation ?? "guest_cart.unknown", request.headers.get(REQUEST_ID_HEADER));
  if (!operation) {
    return trace.reply(new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } }));
  }
  if (!isAllowedWrite(request)) {
    return trace.reply(Response.json({ success: false, statusCode: 403, message: "Request is not allowed", errors: [] }, {
      status: 403, headers: { "Cache-Control": "no-store" },
    }));
  }
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL(request.nextUrl.pathname, origin), {
      method: request.method,
      headers: forwardedApiHeaders(request, trace.requestId),
      body: request.body === null ? undefined : await request.arrayBuffer(),
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return trace.reply(Response.json({ success: false, statusCode: 502, message: "Cart service unavailable", errors: [] }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    }), "unavailable");
  }
}

export { forward as GET, forward as PUT, forward as DELETE };
