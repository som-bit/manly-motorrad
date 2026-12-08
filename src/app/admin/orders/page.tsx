import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopOrders } from "@/features/owner/workshop-orders";

export const metadata = { title: "Workshop orders | Manly Motorrad" };
export const dynamic = "force-dynamic";

export default function WorkshopOrdersPage() {
  return <WorkshopOrdersShell title="Orders" next="/admin/orders"><WorkshopOrders /></WorkshopOrdersShell>;
}
