import { ReturnRequestPage } from "@/features/returns/return-page";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Request a return", referrer: "no-referrer" as const, robots: noIndex };

export default async function ReturnPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <ReturnRequestPage id={isOrderId(orderId) ? orderId : undefined} />;
}
