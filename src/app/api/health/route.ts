// Liveness probe for the host (Render health check). It answers while the process runs and never calls the API,
// so a backend outage does not restart the storefront.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
