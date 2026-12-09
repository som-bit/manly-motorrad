import "server-only";
import { customOrdersPath, parseCustomOrder, parseCustomOrders } from "@/lib/api/custom-orders";
import { parseOrders } from "@/lib/api/customer";
import { enquiriesPath, parseEnquiries, parseEnquiry } from "@/lib/api/enquiries";
import { ordersPath } from "@/lib/api/orders";
import { readServerResource, readyData } from "@/lib/api/server-resource";

// Server reads of the signed-in customer's own records, used to seed client components
// (useCustomerResource `initial`). Each returns undefined when it could not read, and the
// component then loads in the browser exactly as it would without a seed.

export async function readMyOrders() {
  return readyData(await readServerResource("orders.list", ordersPath, parseOrders));
}

export async function readMyEnquiries() {
  return readyData(await readServerResource("enquiries.list", enquiriesPath, parseEnquiries));
}

export async function readMyEnquiry(id: string) {
  return readyData(await readServerResource("enquiries.detail", `${enquiriesPath}/${id}`, parseEnquiry));
}

export async function readMyCustomOrders() {
  return readyData(await readServerResource("customOrders.list", customOrdersPath, parseCustomOrders));
}

export async function readMyCustomOrder(id: string) {
  return readyData(await readServerResource("customOrders.detail", `${customOrdersPath}/${id}`, parseCustomOrder));
}
