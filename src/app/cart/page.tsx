import Link from "next/link";
import { SavedProducts } from "@/features/cart/saved-products";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Cart", robots: noIndex };

export default function CartPage() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href="/catalog">← All parts</Link>
    <header className="shopping-heading">
      <p className="eyebrow">On the bench</p>
      <h1>Your cart</h1>
    </header>
    <SavedProducts kind="cart" />
  </main>;
}
