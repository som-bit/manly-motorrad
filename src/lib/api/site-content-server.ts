import "server-only";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { parseSiteContent, siteContentPath, type SiteContentData } from "@/lib/api/site-content";

export const SITE_CONTENT_TAG = "site-content";

/**
 * The owner's edited wording (GET /api/site-content). Cached for a minute and dropped when the owner saves
 * (POST /api/owner/revalidate). Null when the service is unavailable: callers then keep the built-in copy.
 * `fresh` skips the cache, for the editor itself.
 */
export async function readSiteContent(fresh = false): Promise<SiteContentData | null> {
  const trace = startRequestTrace("site_content.read");
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const response = await fetch(new URL(siteContentPath, origin), {
      headers: { Accept: "application/json", [REQUEST_ID_HEADER]: trace.requestId },
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 60, tags: [SITE_CONTENT_TAG] } }),
      redirect: "manual", signal: AbortSignal.timeout(5000),
    });
    if (response.status !== 200) { trace.complete(response.status); return null; }
    const envelope = await response.json();
    if (envelope?.success !== true) throw new Error("Invalid site content response");
    const content = parseSiteContent(envelope.data);
    trace.complete(200);
    return content;
  } catch {
    trace.complete(502, "unavailable");
    return null;
  }
}
