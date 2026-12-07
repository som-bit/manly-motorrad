import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { isOrderId } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Enquiry photos are private: the customer's session cookie is forwarded and nothing is cached.
export async function GET(request: Request, { params }: { params: Promise<{ enquiryId: string; photoId: string }> }) {
  const trace = startRequestTrace("enquiries.photo", request.headers.get(REQUEST_ID_HEADER));
  const { enquiryId, photoId } = await params;
  const headers = new Headers({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  if (!isOrderId(enquiryId) || !isOrderId(photoId)) return trace.reply(new Response(null, { status: 404, headers }));
  const cookie = request.headers.get("cookie");
  if (!cookie) return trace.reply(new Response(null, { status: 401, headers }));
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL(`/api/users/me/enquiries/${enquiryId}/photos/${photoId}`, origin), {
      headers: { [REQUEST_ID_HEADER]: trace.requestId, cookie },
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    if (upstream.status === 401 || upstream.status === 403 || upstream.status === 404) {
      return trace.reply(new Response(null, { status: upstream.status, headers }));
    }
    const mime = upstream.headers.get("content-type")?.split(";")[0].trim();
    if (!upstream.ok || !mime || !["image/jpeg", "image/png", "image/webp"].includes(mime)) throw new Error("Photo unavailable");
    headers.set("Content-Type", mime);
    return trace.reply(new Response(upstream.body, { status: 200, headers }));
  } catch {
    return trace.reply(new Response(null, { status: 502, headers }), "unavailable");
  }
}
