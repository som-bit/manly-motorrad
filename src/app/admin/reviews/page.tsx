import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopReviews } from "@/features/owner/workshop-reviews";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Review moderation", robots: noIndex };
export const dynamic = "force-dynamic";

export default function WorkshopReviewsPage() {
  return <WorkshopOrdersShell title="Reviews" next="/admin/reviews"><WorkshopReviews /></WorkshopOrdersShell>;
}
