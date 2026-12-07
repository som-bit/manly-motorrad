import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse } from "@/lib/api-proxy";
import { readServerSession } from "@/lib/auth-server";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Five photos of up to 4 MiB each, plus the text fields and multipart framing.
const maxUploadBytes = 5 * 4 * 1024 * 1024 + 64 * 1024;
const tooLarge = "Each photo must be 4 MiB or smaller, with at most 5 photos.";

export async function POST(request: NextRequest) {
  const trace = startRequestTrace("enquiries.create", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    const response = Response.json({ success: false, message, errors: [] }, { status, headers: { "Cache-Control": "no-store" } });
    return trace.reply(response, status === 502 ? "unavailable" : undefined);
  }
  // Keep the same browser-mutation checks as the backend before reading any photo.
  if (request.headers.get("origin") !== request.nextUrl.origin) return failure(403, "Request origin is not allowed");
  if (request.headers.get("x-requested-with") !== "manly-storefront") return failure(403, "Required request header is missing");
  const session = await readServerSession(trace.requestId);
  if (session.status === "error") return failure(502, "Authentication service unavailable");
  if (session.status !== "authenticated") return failure(401, "Sign in to send an enquiry.");
  if (session.user.role !== "customer") return failure(403, "Use a customer account to send an enquiry.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) return failure(415, "Use multipart/form-data");
  if (Number(request.headers.get("content-length")) > maxUploadBytes) return failure(413, tooLarge);
  try {
    const reader = request.body?.getReader();
    if (!reader) return failure(400, "Invalid enquiry upload");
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
    const upstream = await fetch(new URL("/api/users/me/enquiries", origin), {
      method: "POST", headers: forwardedApiHeaders(request, trace.requestId),
      body: Buffer.concat(chunks), cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(60000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "We couldn’t confirm your enquiry was sent. Check My enquiries before sending it again.");
  }
}
