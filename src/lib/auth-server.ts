import "server-only";
import { cookies } from "next/headers";
import { parseUser, type PublicUser } from "@/lib/auth";

type SessionResult = { status: "authenticated"; user: PublicUser } | { status: "guest" | "error" };

// No cross-request cache. Call again at every protected data/action entry point.
export async function readServerSession(): Promise<SessionResult> {
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) return { status: "error" };
    const session = (await cookies()).get("manly_session");
    const response = await fetch(new URL("/api/users/me", origin), {
      headers: session ? { Cookie: `manly_session=${session.value}` } : {},
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) return { status: "guest" };
    if (response.status !== 200) return { status: "error" };
    const result = await response.json();
    if (result.success !== true || result.statusCode !== 200) return { status: "error" };
    return { status: "authenticated", user: parseUser(result.data?.user) };
  } catch {
    return { status: "error" };
  }
}
