import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

const mimes = ["image/jpeg", "image/png", "image/webp"];
const version = /^[a-f0-9]{16}$/;

/**
 * Public product photo proxy. Forwards `v` (version hash) and `w` (600 thumbnail) plus the validators the
 * backend documents (`If-None-Match` in, `ETag` and `Cache-Control` out, 304 passed through), so browsers
 * and CDNs keep the one-year immutable cache. No cookies or credentials go upstream.
 */
export async function proxyProductPhoto(request: Request, operation: string, upstreamPath: string | null): Promise<Response> {
  const trace = startRequestTrace(operation, request.headers.get(REQUEST_ID_HEADER));
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  const incoming = new URL(request.url).searchParams;
  const v = incoming.get("v");
  const w = incoming.get("w");
  if (!upstreamPath || (v !== null && !version.test(v)) || (w !== null && w !== "600")) {
    return trace.reply(new Response(null, { status: upstreamPath ? 400 : 404, headers }));
  }
  try {
    const origin = process.env.CATALOG_API_BASE_URL;
    if (!origin) throw new Error("Missing catalogue API origin");
    const target = new URL(upstreamPath, origin);
    if (v) target.searchParams.set("v", v);
    if (w) target.searchParams.set("w", w);
    const outgoing: Record<string, string> = { [REQUEST_ID_HEADER]: trace.requestId };
    const validator = request.headers.get("if-none-match");
    if (validator) outgoing["If-None-Match"] = validator;
    const upstream = await fetch(target, { headers: outgoing, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000) });
    if (upstream.status === 404) return trace.reply(new Response(null, { status: 404, headers }));
    const etag = upstream.headers.get("etag");
    if (etag) headers.set("ETag", etag);
    const cacheControl = upstream.headers.get("cache-control");
    // Pass the backend's caching through only for responses that are the photo or its 304.
    if (cacheControl && /^public,/.test(cacheControl)) headers.set("Cache-Control", cacheControl);
    if (upstream.status === 304) return trace.reply(new Response(null, { status: 304, headers }));
    const mime = upstream.headers.get("content-type")?.split(";")[0].trim();
    if (!upstream.ok || !mime || !mimes.includes(mime)) throw new Error("Photo unavailable");
    headers.set("Content-Type", mime);
    return trace.reply(new Response(upstream.body, { status: 200, headers }));
  } catch {
    headers.set("Cache-Control", "no-store");
    headers.delete("ETag");
    return trace.reply(new Response(null, { status: 502, headers }), "unavailable");
  }
}
