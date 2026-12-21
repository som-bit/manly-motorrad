import { CustomerOrders } from "@/features/account/customer-orders";
import { readMyOrders } from "@/lib/api/customer-server";
import { noIndex } from "@/lib/site";

export const metadata = { title: "My Orders", robots: noIndex };

export default async function OrdersPage() {
  return <CustomerOrders initialOrders={await readMyOrders()} />;
}
