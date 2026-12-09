import "server-only";
import { REQUEST_ID_HEADER } from "@/lib/request-id";

/**
 * CSRF guard for proxied writes: a non-GET request must come from this site's own pages
 * (same Origin) and carry the header that requestApi adds. Reads always pass.
 */
export function isAllowedWrite(request: Request & { nextUrl: URL }) {
  if (request.method === "GET" || request.method === "HEAD") return true;
  return request.headers.get("origin") === request.nextUrl.origin
    && request.headers.get("x-requested-with") === "manly-storefront";
}

export function forwardedApiHeaders(request: Request, requestId: string) {
  const headers = new Headers({ [REQUEST_ID_HEADER]: requestId });
  for (const name of ["content-type", "cookie", "origin", "x-requested-with"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  return headers;
}

export function forwardedApiResponse(upstream: Response) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const name of ["content-type", "retry-after"]) {
    const value = upstream.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) headers.append("Set-Cookie", cookie);
  return new Response(upstream.body, { status: upstream.status, headers });
}
