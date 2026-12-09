import Link from "next/link";
import { SavedProducts } from "@/features/cart/saved-products";

export const metadata = { title: "Wishlist | Manly Motorrad" };

export default function WishlistPage() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href="/catalog">← All parts</Link>
    <header className="shopping-heading">
      <p className="eyebrow">Set aside</p>
      <h1>Your wishlist</h1>
    </header>
    <SavedProducts kind="wishlist" />
  </main>;
}
