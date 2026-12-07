import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse } from "@/lib/api-proxy";
import { readServerSession } from "@/lib/auth-server";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const maxUploadBytes = 4 * 1024 * 1024 + 64 * 1024;
export async function POST(request: NextRequest) {
  const trace = startRequestTrace("catalog.publish", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    const response = Response.json({ success: false, message, errors: [] }, { status, headers: { "Cache-Control": "no-store" } });
    return trace.reply(response, status === 502 ? "unavailable" : undefined);
  }
  // Keep the same browser-mutation checks as the backend before reading a file.
  if (request.headers.get("origin") !== request.nextUrl.origin) return failure(403, "Request origin is not allowed");
  if (request.headers.get("x-requested-with") !== "manly-storefront") return failure(403, "Required request header is missing");
  const session = await readServerSession(trace.requestId);
  if (session.status === "error") return failure(502, "Authentication service unavailable");
  if (session.status !== "authenticated") return failure(401, "Authentication required");
  if (session.user.role !== "owner") return failure(403, "Owner access required");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) return failure(415, "Use multipart/form-data");
  if (Number(request.headers.get("content-length")) > maxUploadBytes) return failure(413, "Photo must be 4 MiB or smaller");
  try {
    const reader = request.body?.getReader();
    if (!reader) return failure(400, "Invalid product upload");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxUploadBytes) { await reader.cancel(); return failure(413, "Photo must be 4 MiB or smaller"); }
      chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL("/api/products/publish", origin), {
      method: "POST", headers: forwardedApiHeaders(request, trace.requestId),
      body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(45000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "We couldn’t confirm publication. Check the catalogue before retrying.");
  }
}
