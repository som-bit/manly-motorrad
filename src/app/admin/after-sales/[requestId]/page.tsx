import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopAfterSalesDetail } from "@/features/owner/workshop-after-sales-detail";
import { StatePanel } from "@/components/storefront-state";
import { ownerAfterSalesHref } from "@/lib/api/owner-after-sales";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "After-sales request", robots: noIndex, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function WorkshopAfterSalesRequestPage({ params }: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await params;
  const valid = isOrderId(requestId);
  return <WorkshopOrdersShell title="After-sales request" next={valid ? ownerAfterSalesHref(requestId) : "/admin/after-sales"}>
    {valid ? <WorkshopAfterSalesDetail key={requestId} id={requestId} />
      : <StatePanel title="Request not found" description="Return to the list of requests." />}
  </WorkshopOrdersShell>;
}
