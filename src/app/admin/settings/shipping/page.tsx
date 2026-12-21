import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopShipping } from "@/features/owner/workshop-shipping";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Shipping settings", robots: noIndex };
export const dynamic = "force-dynamic";

export default function ShippingSettingsPage() {
  return <WorkshopOrdersShell title="Shipping" next="/admin/settings/shipping"><WorkshopShipping /></WorkshopOrdersShell>;
}
