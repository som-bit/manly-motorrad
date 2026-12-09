import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopEnquiryDetail } from "@/features/owner/workshop-enquiry-detail";
import { StatePanel } from "@/components/storefront-state";
import { ownerEnquiryHref } from "@/lib/api/owner-enquiries";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop enquiry", robots: noIndex, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function WorkshopEnquiryPage({ params }: { params: Promise<{ enquiryId: string }> }) {
  const { enquiryId } = await params;
  const valid = isOrderId(enquiryId);
  return <WorkshopOrdersShell title="Enquiry" next={valid ? ownerEnquiryHref(enquiryId) : "/admin/enquiries"}>
    {valid ? <WorkshopEnquiryDetail key={enquiryId} id={enquiryId} />
      : <StatePanel title="Enquiry not found" description="Return to the inbox to find an enquiry." />}
  </WorkshopOrdersShell>;
}
