import { CustomOrderDetail } from "@/components/custom-order-detail";
import { isOrderId } from "@/lib/storefront-validation";

export const metadata = { title: "Custom order | Manly Motorrad", referrer: "no-referrer" as const };

export default async function CustomOrderPage({ params, searchParams }: {
  params: Promise<{ customOrderId: string }>; searchParams: Promise<{ accepted?: string | string[] }>;
}) {
  const [{ customOrderId }, { accepted }] = await Promise.all([params, searchParams]);
  return <CustomOrderDetail key={customOrderId} id={isOrderId(customOrderId) ? customOrderId : undefined} justAccepted={accepted === "1"} />;
}
