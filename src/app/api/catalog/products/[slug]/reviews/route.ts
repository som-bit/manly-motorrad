import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { productSlugPattern } from "@/lib/storefront-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const trace = startRequestTrace("catalog.review.list", request.headers.get(REQUEST_ID_HEADER));
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const page = query.get("page") ?? "1";
  const limit = query.get("limit") ?? "10";
  const headers = { "Cache-Control": "no-store" };
  const failure = (status: number, message: string) => trace.reply(Response.json({
    success: false, statusCode: status, message, errors: [],
  }, { status, headers }), status === 502 ? "unavailable" : undefined);

  if (!productSlugPattern.test(slug)) return failure(404, "Product not found");
  if (!/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page)) || limit !== "10") {
    return failure(400, "Use a positive page number and a limit of 10.");
  }
  try {
    const origin = process.env.CATALOG_API_BASE_URL;
    if (!origin) throw new Error("Missing catalogue API origin");
    const upstream = await fetch(new URL("/api/catalog/products/" + slug + "/reviews?" + new URLSearchParams({ page, limit }), origin), {
      headers: { Accept: "application/json", [REQUEST_ID_HEADER]: trace.requestId },
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    const contentType = upstream.headers.get("content-type");
    if ((upstream.status >= 300 && upstream.status < 400) || !contentType?.startsWith("application/json")) {
      throw new Error("Invalid reviews response");
    }
    return trace.reply(new Response(upstream.body, {
      status: upstream.status, headers: { ...headers, "Content-Type": contentType },
    }));
  } catch {
    return failure(502, "Reviews are temporarily unavailable.");
  }
}
