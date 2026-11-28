import { parseUser, type PublicUser } from "@/lib/auth";

export type FieldError = { field: string; message: string };
export class AuthError extends Error {
  constructor(message: string, public status: number, public fields: FieldError[] = [], public retryAfter: string | null = null) {
    super(message);
    this.name = "AuthError";
  }
}

type Endpoint = "register" | "login" | "logout" | "me" | "forgot-password" | "reset-password";
export async function authRequest(endpoint: Endpoint, method: "GET" | "POST" | "PATCH", body?: Record<string, unknown>) {
  try {
    const response = await fetch(`/api/users/${endpoint}`, {
      method, credentials: "include", cache: "no-store",
      headers: {
        ...(method === "GET" ? {} : { "X-Requested-With": "manly-storefront" }),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new AuthError(typeof result.message === "string" ? result.message : "Authentication service unavailable", response.status,
        Array.isArray(result.errors) ? result.errors.filter((error: FieldError) => error && typeof error.field === "string" && typeof error.message === "string") : [],
        response.headers.get("retry-after"));
    }
    const expectedStatus = endpoint === "register" ? 201 : endpoint === "forgot-password" ? 202 : 200;
    if (response.status !== expectedStatus || result.success !== true || result.statusCode !== expectedStatus) throw new Error("Invalid authentication response");
    const hasUser = endpoint === "register" || endpoint === "login" || endpoint === "me";
    const user: PublicUser | null = hasUser ? parseUser(result.data?.user) : null;
    if (!hasUser && result.data !== null) throw new Error("Invalid authentication response");
    return { user, message: result.message as string };
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError("Authentication service unavailable", 502);
  }
}
