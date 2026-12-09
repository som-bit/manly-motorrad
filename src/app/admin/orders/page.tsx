import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopOrders } from "@/features/owner/workshop-orders";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop orders", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopOrdersPage() {
  return <WorkshopOrdersShell title="Orders" next="/admin/orders"><WorkshopOrders /></WorkshopOrdersShell>;
}
