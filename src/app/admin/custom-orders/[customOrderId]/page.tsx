import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopCustomOrderDetail } from "@/features/owner/workshop-custom-order-detail";
import { StatePanel } from "@/components/storefront-state";
import { ownerCustomOrderHref } from "@/lib/api/owner-custom-orders";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop custom order", robots: noIndex, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function WorkshopCustomOrderPage({ params }: { params: Promise<{ customOrderId: string }> }) {
  const { customOrderId } = await params;
  const valid = isOrderId(customOrderId);
  return <WorkshopOrdersShell title="Custom order" next={valid ? ownerCustomOrderHref(customOrderId) : "/admin/custom-orders"}>
    {valid ? <WorkshopCustomOrderDetail key={customOrderId} id={customOrderId} />
      : <StatePanel title="Custom order not found" description="Return to the production board." />}
  </WorkshopOrdersShell>;
}
