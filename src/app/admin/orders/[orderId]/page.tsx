import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopOrderDetail } from "@/features/owner/workshop-order-detail";
import { StatePanel } from "@/components/storefront-state";
import { ownerOrderHref } from "@/lib/api/owner";
import { isOrderId } from "@/lib/storefront-validation";

export const metadata = { title: "Workshop order | Manly Motorrad" };
export const dynamic = "force-dynamic";

export default async function WorkshopOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const valid = isOrderId(orderId);
  return <WorkshopOrdersShell title="Order details" next={valid ? ownerOrderHref(orderId) : "/admin/orders"}>
    {valid ? <WorkshopOrderDetail key={orderId} id={orderId} />
      : <StatePanel title="Order not found" description="Return to the orders list to find a saved order." />}
  </WorkshopOrdersShell>;
}
