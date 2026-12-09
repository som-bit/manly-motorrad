import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopEnquiries } from "@/features/owner/workshop-enquiries";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop enquiries", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopEnquiriesPage() {
  return <WorkshopOrdersShell title="Enquiries" next="/admin/enquiries"><WorkshopEnquiries /></WorkshopOrdersShell>;
}
