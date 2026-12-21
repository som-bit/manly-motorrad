import { notFound } from "next/navigation";
import { Checkout, type BuyNow } from "@/features/checkout/checkout-review";
import { getProduct } from "@/lib/api/catalog";
import { noIndex } from "@/lib/site";
import { productSlugPattern } from "@/lib/storefront-validation";

export const metadata = { title: "Checkout", robots: noIndex };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** `?buyNow=<slug>&qty=<n>` checks out that one part without touching the cart. */
export default async function CheckoutPage({ searchParams }: Props) {
  const query = await searchParams;
  const slug = typeof query.buyNow === "string" ? query.buyNow : undefined;
  if (!slug) return <Checkout />;
  if (!productSlugPattern.test(slug)) notFound();
  const qty = typeof query.qty === "string" && /^[1-9]\d?$/.test(query.qty) ? Number(query.qty) : 1;
  const result = await getProduct(slug);
  if (result.status === "not-found") notFound();
  if (result.status !== "ok") return <Checkout />;
  const { name, price, availability, photos } = result.data;
  const buyNow: BuyNow = {
    quantity: qty,
    product: {
      slug, name, imageUrl: photos[0]?.thumb ?? photos[0]?.src ?? null, availability: availability ?? null,
      currency: price?.currency ?? null, pricePaise: price && price.currency === "INR" ? Math.round(price.amount * 100) : null,
    },
  };
  return <Checkout buyNow={buyNow} />;
}
