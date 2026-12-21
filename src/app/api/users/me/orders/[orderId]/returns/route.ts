import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse, isSameOrigin } from "@/lib/api/proxy";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { isOrderId } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Five photos of up to 5 MB each, plus the text fields and multipart framing.
const maxUploadBytes = 5 * 5 * 1024 * 1024 + 64 * 1024;
const tooLarge = "Each photo must be 5 MB or smaller, with at most 5 photos.";

// Return requests carry photos, so they get their own size-capped route instead of the JSON proxy.
export async function POST(request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const trace = startRequestTrace("returns.create", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    const response = Response.json({ success: false, statusCode: status, message, errors: [] }, { status, headers: { "Cache-Control": "no-store" } });
    return trace.reply(response, status === 502 ? "unavailable" : undefined);
  }
  const { orderId } = await params;
  if (!isOrderId(orderId)) return failure(404, "Not found");
  if (!isSameOrigin(request)) return failure(403, "Request is not allowed");
  if (request.headers.get("x-requested-with") !== "manly-storefront") return failure(403, "Request is not allowed");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) return failure(415, "Use multipart/form-data");
  if (Number(request.headers.get("content-length")) > maxUploadBytes) return failure(413, tooLarge);
  try {
    const reader = request.body?.getReader();
    if (!reader) return failure(400, "Invalid return upload");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxUploadBytes) { await reader.cancel(); return failure(413, tooLarge); }
      chunks.push(value);
    }
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL(`/api/users/me/orders/${orderId}/returns`, origin), {
      method: "POST", headers: forwardedApiHeaders(request, trace.requestId),
      body: Buffer.concat(chunks), cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(60000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "We couldn’t confirm your return was sent. Check this order before sending it again.");
  }
}
