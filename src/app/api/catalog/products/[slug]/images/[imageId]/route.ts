import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Public gallery photo of a published product (GET /api/catalog/products/{slug}/images/{imageId}).
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; imageId: string }> }) {
  const trace = startRequestTrace("catalog.gallery_image", request.headers.get(REQUEST_ID_HEADER));
  const { slug, imageId } = await params;
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !/^[0-9a-fA-F]{24}$/.test(imageId)) return trace.reply(new Response(null, { status: 404, headers }));
  try {
    const origin = process.env.CATALOG_API_BASE_URL;
    if (!origin) throw new Error("Missing catalogue API origin");
    // Public images need no owner cookie or browser credentials upstream.
    const upstream = await fetch(new URL(`/api/catalog/products/${slug}/images/${imageId}`, origin), {
      headers: { [REQUEST_ID_HEADER]: trace.requestId },
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    if (upstream.status === 404) return trace.reply(new Response(null, { status: 404, headers }));
    const mime = upstream.headers.get("content-type")?.split(";")[0].trim();
    if (!upstream.ok || !mime || !["image/jpeg", "image/png", "image/webp"].includes(mime)) throw new Error("Photo unavailable");
    headers.set("Content-Type", mime);
    return trace.reply(new Response(upstream.body, { status: 200, headers }));
  } catch {
    return trace.reply(new Response(null, { status: 502, headers }), "unavailable");
  }
}
