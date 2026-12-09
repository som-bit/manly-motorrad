import "server-only";
import { cookies } from "next/headers";
import { parseUser, type PublicUser } from "@/lib/auth";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

type SessionResult = { status: "authenticated"; user: PublicUser } | { status: "guest" | "error" };

// No cross-request cache. Call again at every protected data/action entry point.
export async function readServerSession(incomingId?: string): Promise<SessionResult> {
  const trace = startRequestTrace("auth.session", incomingId);
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const session = (await cookies()).get("manly_session");
    const headers = new Headers({ [REQUEST_ID_HEADER]: trace.requestId });
    if (session) headers.set("Cookie", `manly_session=${session.value}`);
    const response = await fetch(new URL("/api/users/me", origin), {
      headers, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) {
      trace.complete(401);
      return { status: "guest" };
    }
    if (response.status !== 200) {
      trace.complete(response.status);
      return { status: "error" };
    }
    const result = await response.json();
    if (result.success !== true || result.statusCode !== 200) throw new Error("Invalid session response");
    const user = parseUser(result.data?.user);
    trace.complete(200);
    return { status: "authenticated", user };
  } catch {
    trace.complete(502, "unavailable");
    return { status: "error" };
  }
}
