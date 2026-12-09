import "server-only";
import { parseOwnerProductPage, parseProductEnvelope } from "@/lib/api/owner-products";
import { readServerResource, type ServerResult } from "@/lib/api/server-resource";
import { isOrderId } from "@/lib/storefront-validation";

export function readOwnerProducts(page: number) {
  return readServerResource("owner.products.list", `/api/owner/products?page=${page}&limit=50`, parseOwnerProductPage);
}

export function readOwnerProduct(productId: string): Promise<ServerResult<ReturnType<typeof parseProductEnvelope>>> {
  if (!isOrderId(productId)) return Promise.resolve({ status: "not-found" });
  return readServerResource("owner.products.detail", `/api/owner/products/${productId}`, parseProductEnvelope);
}
