import { NextRequest } from "next/server";
import { forwardedApiHeaders, forwardedApiResponse } from "@/lib/api-proxy";
import { readServerSession } from "@/lib/auth-server";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { instagramPostUrl } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const maxPreviewBytes = 8192;

export async function POST(request: NextRequest) {
  const trace = startRequestTrace("owner.instagram.preview", request.headers.get(REQUEST_ID_HEADER));
  function failure(status: number, message: string) {
    return trace.reply(Response.json({ success: false, statusCode: status, message, errors: [] }, {
      status, headers: { "Cache-Control": "no-store" },
    }), status === 502 ? "unavailable" : undefined);
  }

  if (request.headers.get("origin") !== request.nextUrl.origin) return failure(403, "Request origin is not allowed");
  if (request.headers.get("x-requested-with") !== "manly-storefront") return failure(403, "Required request header is missing");
  const session = await readServerSession(trace.requestId);
  if (session.status === "error") return failure(502, "Authentication service unavailable");
  if (session.status !== "authenticated") return failure(401, "Authentication required");
  if (session.user.role !== "owner") return failure(403, "Owner access required");
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") return failure(415, "Use application/json");
  if (Number(request.headers.get("content-length")) > maxPreviewBytes) return failure(413, "Preview request is too large");

  let instagramUrl: string | null;
  try {
    const reader = request.body?.getReader();
    if (!reader) return failure(400, "Enter an HTTPS Instagram post or Reel link");
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0;
    let body = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxPreviewBytes) {
        await reader.cancel();
        return failure(413, "Preview request is too large");
      }
      body += decoder.decode(value, { stream: true });
    }
    const payload = JSON.parse(body + decoder.decode()) as { instagramUrl?: unknown } | null;
    const input = payload?.instagramUrl;
    instagramUrl = typeof input === "string" && input.length <= 2048 ? instagramPostUrl(input) : null;
  } catch {
    return failure(400, "Enter an HTTPS Instagram post or Reel link");
  }
  if (!instagramUrl) return failure(400, "Enter an HTTPS Instagram post or Reel link");

  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) return failure(502, "Instagram preview is temporarily unavailable");
    const upstream = await fetch(new URL("/api/owner/instagram/preview", origin), {
      method: "POST",
      headers: forwardedApiHeaders(request, trace.requestId),
      body: JSON.stringify({ instagramUrl }),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    return trace.reply(forwardedApiResponse(upstream));
  } catch {
    return failure(502, "Instagram preview is temporarily unavailable");
  }
}
