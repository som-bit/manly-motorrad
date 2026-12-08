import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { readServerSession } from "@/lib/auth-server";
import { CATALOG_TAG } from "@/lib/catalog-client";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// After an owner edit, drop cached catalog data so the next storefront request shows it.
export async function POST(request: NextRequest) {
  const trace = startRequestTrace("owner.revalidate", request.headers.get(REQUEST_ID_HEADER));
  const reply = (status: number, message: string) => trace.reply(Response.json(
    { success: status === 200, statusCode: status, message, data: null, errors: [] }, { status, headers: { "Cache-Control": "no-store" } }));
  if (request.headers.get("origin") !== request.nextUrl.origin
    || request.headers.get("x-requested-with") !== "manly-storefront") return reply(403, "Request is not allowed");
  const session = await readServerSession(trace.requestId);
  if (session.status === "error") return reply(502, "Authentication service unavailable");
  if (session.status !== "authenticated") return reply(401, "Authentication required");
  if (session.user.role !== "owner") return reply(403, "Owner access required");
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return reply(200, "Catalog refreshed");
}
