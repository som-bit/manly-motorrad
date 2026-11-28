import { NextRequest } from "next/server";
import { readServerSession } from "@/lib/auth-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const maxUploadBytes = 4 * 1024 * 1024 + 64 * 1024;
function failure(status: number, message: string) {
  return Response.json({ success: false, message, errors: [] }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  // Keep the same browser-mutation checks as the backend before reading a file.
  if (request.headers.get("origin") !== request.nextUrl.origin) return failure(403, "Request origin is not allowed");
  if (request.headers.get("x-requested-with") !== "manly-storefront") return failure(403, "Required request header is missing");
  const session = await readServerSession();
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
    const headers = new Headers();
    for (const name of ["content-type", "cookie", "origin", "x-requested-with"]) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }
    const upstream = await fetch(new URL("/api/products/publish", origin), {
      method: "POST", headers, body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(45000),
    });
    const outgoing = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value !== null) outgoing.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) outgoing.append("Set-Cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch {
    return failure(502, "We couldn’t confirm publication. Check the catalogue before retrying.");
  }
}
