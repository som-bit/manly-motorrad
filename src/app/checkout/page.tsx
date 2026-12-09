import { Checkout } from "@/features/checkout/checkout-review";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Checkout", robots: noIndex };

export default function CheckoutPage() {
  return <Checkout />;
}
