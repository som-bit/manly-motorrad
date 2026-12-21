import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/api/proxy";
import { readServerSession } from "@/lib/api/session";
import { CATALOG_TAG } from "@/lib/api/catalog";
import { SITE_CONTENT_TAG } from "@/lib/api/site-content-server";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// After an owner edit, drop cached catalog and site content so the next storefront request shows it.
export async function POST(request: NextRequest) {
  const trace = startRequestTrace("owner.revalidate", request.headers.get(REQUEST_ID_HEADER));
  const reply = (status: number, message: string) => trace.reply(Response.json(
    { success: status === 200, statusCode: status, message, data: null, errors: [] }, { status, headers: { "Cache-Control": "no-store" } }));
  if (!isSameOrigin(request)
    || request.headers.get("x-requested-with") !== "manly-storefront") return reply(403, "Request is not allowed");
  const session = await readServerSession(trace.requestId);
  if (session.status === "error") return reply(502, "Authentication service unavailable");
  if (session.status !== "authenticated") return reply(401, "Authentication required");
  if (session.user.role !== "owner") return reply(403, "Owner access required");
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidateTag(SITE_CONTENT_TAG, { expire: 0 });
  return reply(200, "Storefront refreshed");
}
