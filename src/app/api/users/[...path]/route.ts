import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const allowed = new Set(["register", "login", "logout", "me", "forgot-password", "reset-password"]);

async function forward(request: NextRequest) {
  const endpoint = request.nextUrl.pathname.slice("/api/users/".length);
  if (!allowed.has(endpoint)) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const headers = new Headers();
  for (const name of ["content-type", "cookie", "origin", "x-requested-with"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const upstream = await fetch(new URL(request.nextUrl.pathname + request.nextUrl.search, origin), {
      method: request.method, headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    const outgoing = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value !== null) outgoing.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) outgoing.append("Set-Cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch {
    return Response.json({ success: false, message: "Authentication service unavailable", errors: [] }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}
export { forward as GET, forward as POST, forward as PATCH };
