import { WorkshopOrdersShell } from "@/components/workshop-orders-shell";
import { WorkshopOrders } from "@/components/workshop-orders";

export const metadata = { title: "Workshop orders | Manly Motorrad" };
export const dynamic = "force-dynamic";

export default function WorkshopOrdersPage() {
  return <WorkshopOrdersShell title="Orders" next="/admin/orders"><WorkshopOrders /></WorkshopOrdersShell>;
}
