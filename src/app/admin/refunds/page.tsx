import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopRefunds } from "@/features/owner/workshop-refunds";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Refunds", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopRefundsPage() {
  return <WorkshopOrdersShell title="Refunds" next="/admin/refunds"><WorkshopRefunds /></WorkshopOrdersShell>;
}
