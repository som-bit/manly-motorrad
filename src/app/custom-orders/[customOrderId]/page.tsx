import { CustomOrderDetail } from "@/features/custom-orders/custom-order-detail";
import { readMyCustomOrder } from "@/lib/api/customer-server";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Custom order", referrer: "no-referrer" as const, robots: noIndex };

export default async function CustomOrderPage({ params, searchParams }: {
  params: Promise<{ customOrderId: string }>; searchParams: Promise<{ accepted?: string | string[] }>;
}) {
  const [{ customOrderId }, { accepted }] = await Promise.all([params, searchParams]);
  const id = isOrderId(customOrderId) ? customOrderId : undefined;
  const initial = id ? await readMyCustomOrder(id) : undefined;
  return <CustomOrderDetail key={customOrderId} id={id} justAccepted={accepted === "1"} initial={initial} />;
}
