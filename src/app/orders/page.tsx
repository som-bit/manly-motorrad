import { CustomerOrders } from "@/components/customer-orders";
import { readMyOrders } from "@/lib/api/customer-server";

export const metadata = { title: "My Orders | Manly Motorrad" };

export default async function OrdersPage() {
  return <CustomerOrders initialOrders={await readMyOrders()} />;
}
