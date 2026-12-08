import { CustomerOrder } from "@/features/account/customer-orders";
import { isOrderId } from "@/lib/storefront-validation";

export const metadata = { title: "Order details | Manly Motorrad", referrer: "no-referrer" as const };

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ orderId: string }>; searchParams: Promise<{ check?: string | string[] }>;
}) {
  const [{ orderId }, { check }] = await Promise.all([params, searchParams]);
  return <CustomerOrder key={orderId} id={isOrderId(orderId) ? orderId : undefined} checkPayment={check === "payment"} />;
}
