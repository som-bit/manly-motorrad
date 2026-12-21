import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopInvoices } from "@/features/owner/workshop-invoices";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Workshop invoices", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopInvoicesPage() {
  return <WorkshopOrdersShell title="Invoices" next="/admin/invoices"><WorkshopInvoices /></WorkshopOrdersShell>;
}
