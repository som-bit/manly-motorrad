import { WorkshopCoupons } from "@/features/owner/workshop-coupons";
import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Coupons", robots: noIndex };
export const dynamic = "force-dynamic";

export default function CouponsPage() {
  return <WorkshopOrdersShell title="Coupons" next="/admin/coupons"><WorkshopCoupons /></WorkshopOrdersShell>;
}
