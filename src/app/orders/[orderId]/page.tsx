import { CustomerOrder } from "@/features/account/customer-orders";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Order details", referrer: "no-referrer" as const, robots: noIndex };

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ orderId: string }>; searchParams: Promise<{ check?: string | string[]; returned?: string | string[] }>;
}) {
  const [{ orderId }, { check, returned }] = await Promise.all([params, searchParams]);
  return <CustomerOrder key={orderId} id={isOrderId(orderId) ? orderId : undefined} checkPayment={check === "payment"} justReturned={returned === "1"} />;
}
