import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopAfterSales } from "@/features/owner/workshop-after-sales";
import { noIndex } from "@/lib/site";

export const metadata = { title: "After-sales requests", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopAfterSalesPage() {
  return <WorkshopOrdersShell title="After-sales" next="/admin/after-sales"><WorkshopAfterSales /></WorkshopOrdersShell>;
}
