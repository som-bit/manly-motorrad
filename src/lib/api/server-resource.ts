import "server-only";
import { cookies } from "next/headers";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

export type ServerResult<T> = { status: "ready"; data: T } | { status: "guest" | "denied" | "not-found" | "unavailable" };

/**
 * Reads a signed-in API resource on the server with the visitor's session cookie: the same
 * upstream path and envelope the browser gets through the /api proxy, parsed by the same parser.
 * Never throws on a failed read: every failure is a status the page can render or hand to the client to retry.
 * Next.js's own signal from cookies() (how it marks a page as dynamic) is not a failure and passes through.
 */
export async function readServerResource<T>(operation: string, path: string, parse: (value: unknown) => T): Promise<ServerResult<T>> {
  const session = (await cookies()).get("manly_session");
  const trace = startRequestTrace(operation);
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    if (!session) return { status: "guest" };
    const response = await fetch(new URL(path, origin), {
      headers: { [REQUEST_ID_HEADER]: trace.requestId, Cookie: `manly_session=${session.value}` },
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    if (response.status !== 200) {
      trace.complete(response.status);
      if (response.status === 401) return { status: "guest" };
      if (response.status === 403) return { status: "denied" };
      if (response.status === 404) return { status: "not-found" };
      return { status: "unavailable" };
    }
    const envelope = await response.json();
    if (envelope?.success !== true || envelope.statusCode !== 200) throw new Error("Invalid API response");
    const data = parse(envelope.data);
    trace.complete(200);
    return { status: "ready", data };
  } catch {
    trace.complete(502, "unavailable");
    return { status: "unavailable" };
  }
}

/** The data when the read succeeded, for seeding a client component; otherwise undefined. */
export function readyData<T>(result: ServerResult<T>): T | undefined {
  return result.status === "ready" ? result.data : undefined;
}
