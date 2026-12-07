import "server-only";
import { cookies } from "next/headers";
import { ownerDashboardPath, parseDashboard, type OwnerDashboard } from "@/lib/owner-api";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export type { OwnerDashboard } from "@/lib/owner-api";

type DashboardResult =
  | { status: "ready"; data: OwnerDashboard }
  | { status: "guest" | "denied" | "unavailable" };

export async function readOwnerDashboard(): Promise<DashboardResult> {
  const trace = startRequestTrace("owner.dashboard");
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const session = (await cookies()).get("manly_session");
    if (!session) return { status: "guest" };

    const response = await fetch(new URL(ownerDashboardPath, origin), {
      headers: { [REQUEST_ID_HEADER]: trace.requestId, Cookie: `manly_session=${session.value}` },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status !== 200) {
      trace.complete(response.status);
      if (response.status === 401) return { status: "guest" };
      if (response.status === 403) return { status: "denied" };
      return { status: "unavailable" };
    }
    const envelope = await response.json();
    if (envelope?.success !== true || envelope.statusCode !== 200) throw new Error("Invalid dashboard response");
    const data = parseDashboard(envelope.data);
    trace.complete(200);
    return { status: "ready", data };
  } catch {
    trace.complete(502, "unavailable");
    return { status: "unavailable" };
  }
}
