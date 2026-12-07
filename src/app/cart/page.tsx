import Link from "next/link";
import { SavedProducts } from "@/components/saved-products";

export const metadata = { title: "Cart | Manly Motorrad" };

export default function CartPage() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href="/catalog">← Continue browsing</Link>
    <header className="shopping-heading">
      <p className="eyebrow"><span className="accent-line" />Your selection</p>
      <h1>Your cart</h1>
    </header>
    <SavedProducts kind="cart" />
  </main>;
}
