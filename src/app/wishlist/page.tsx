import Link from "next/link";
import { SavedProducts } from "@/components/saved-products";

export const metadata = { title: "Wishlist | Manly Motorrad" };

export default function WishlistPage() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href="/catalog">← Continue browsing</Link>
    <header className="shopping-heading">
      <p className="eyebrow"><span className="accent-line" />Saved for later</p>
      <h1>Your wishlist</h1>
    </header>
    <SavedProducts kind="wishlist" />
  </main>;
}
