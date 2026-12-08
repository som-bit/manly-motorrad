import "server-only";
import { cookies } from "next/headers";
import { parseOwnerProductPage, parseProductEnvelope } from "@/lib/api/owner-products";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";
import { isOrderId } from "@/lib/storefront-validation";

type OwnerResult<T> = { status: "ready"; data: T } | { status: "guest" | "denied" | "not-found" | "unavailable" };

async function ownerGet<T>(operation: string, path: string, parse: (value: unknown) => T): Promise<OwnerResult<T>> {
  const trace = startRequestTrace(operation);
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const session = (await cookies()).get("manly_session");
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
    if (envelope?.success !== true || envelope.statusCode !== 200) throw new Error("Invalid owner response");
    const data = parse(envelope.data);
    trace.complete(200);
    return { status: "ready", data };
  } catch {
    trace.complete(502, "unavailable");
    return { status: "unavailable" };
  }
}

export function readOwnerProducts(page: number) {
  return ownerGet("owner.products.list", `/api/owner/products?page=${page}&limit=50`, parseOwnerProductPage);
}

export function readOwnerProduct(productId: string): Promise<OwnerResult<ReturnType<typeof parseProductEnvelope>>> {
  if (!isOrderId(productId)) return Promise.resolve({ status: "not-found" });
  return ownerGet("owner.products.detail", `/api/owner/products/${productId}`, parseProductEnvelope);
}
