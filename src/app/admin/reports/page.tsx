import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopReports } from "@/features/owner/workshop-reports";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Reports", robots: noIndex };
export const dynamic = "force-dynamic";

export default function ReportsPage() {
  return <WorkshopOrdersShell title="Reports" next="/admin/reports"><WorkshopReports /></WorkshopOrdersShell>;
}
