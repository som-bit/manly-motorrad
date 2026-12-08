import { parseUser, type PublicUser } from "@/lib/auth";
import { fetchBrowserApi } from "@/lib/api/browser";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";
import { isOrderId } from "@/lib/storefront-validation";

export type FieldError = { field: string; message: string; code?: string; orderId?: string };

function parseFieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry.field !== "string" || typeof entry.message !== "string") return [];
    return [{
      field: entry.field, message: entry.message,
      ...(typeof entry.code === "string" && { code: entry.code }),
      ...(isOrderId(entry.orderId) && { orderId: entry.orderId }),
    }];
  });
}
export class AuthError extends Error {
  constructor(
    message: string, public status: number, public fields: FieldError[] = [],
    public retryAfter: string | null = null, public requestId?: string, public code?: string, public orderId?: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export type ApiMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export async function requestApi(operation: string, path: string, method: ApiMethod, body?: object, signal?: AbortSignal, outgoingRequestId?: string) {
  const id = validRequestId(outgoingRequestId);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(cancel, 10000);
  if (signal?.aborted) cancel();
  else signal?.addEventListener("abort", cancel, { once: true });
  try {
    const response = await fetchBrowserApi(operation, path, {
      method, credentials: path.startsWith("/api/users/") || path.startsWith("/api/owner/") || path === "/api/cart" || path.startsWith("/api/cart/") ? "include" : "omit", cache: "no-store",
      headers: {
        ...(id && { [REQUEST_ID_HEADER]: id }),
        ...(method === "GET" ? {} : { "X-Requested-With": "manly-storefront" }),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const requestId = validRequestId(response.headers.get(REQUEST_ID_HEADER)) ?? id;
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const fallback = response.status === 401 ? "Sign in to continue."
        : response.status === 403 ? "You don’t have access to this action."
        : response.status === 409 ? "The request conflicts with the current saved details. Review them and try again."
        : response.status === 400 || response.status === 422 ? "Check the details and try again."
        : "We couldn’t complete your request. Try again.";
      throw new AuthError(typeof result?.message === "string" ? result.message : fallback, response.status,
        parseFieldErrors(result?.errors),
        response.headers.get("retry-after"), requestId, typeof result?.code === "string" ? result.code : undefined,
        response.status === 409 && isOrderId(result?.orderId) ? result.orderId : undefined);
    }
    if (result?.success !== true || result.statusCode !== response.status) {
      throw new AuthError("We couldn’t read the service response. Try again.", 502, [], null, requestId);
    }
    return { status: response.status, data: result.data as unknown, message: typeof result.message === "string" ? result.message : "", requestId };
  } catch (error) {
    if (error instanceof AuthError || signal?.aborted) throw error;
    throw new AuthError("The service is temporarily unavailable. Try again.", 502, [], null, id);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}

type Endpoint = "register" | "login" | "logout" | "me" | "forgot-password" | "reset-password" | "change-password";
export async function authRequest(endpoint: Endpoint, method: "GET" | "POST" | "PATCH", body?: Record<string, unknown>, signal?: AbortSignal) {
  let requestId: string | undefined;
  try {
    const result = await requestApi(`auth.${endpoint}`, `/api/users/${endpoint}`, method, body, signal);
    requestId = result.requestId;
    const expectedStatus = endpoint === "register" ? 201 : endpoint === "forgot-password" ? 202 : 200;
    if (result.status !== expectedStatus) throw new Error("Invalid authentication response");
    const hasUser = endpoint === "register" || endpoint === "login" || endpoint === "me";
    const data = result.data as { user?: unknown } | null;
    const user: PublicUser | null = hasUser ? parseUser(data?.user) : null;
    if (!hasUser && result.data !== null) throw new Error("Invalid authentication response");
    return { user, message: result.message };
  } catch (error) {
    if (error instanceof AuthError || signal?.aborted) throw error;
    throw new AuthError("Authentication service unavailable", 502, [], null, requestId);
  }
}
