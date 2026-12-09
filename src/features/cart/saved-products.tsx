"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback, CustomerOnly, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CartLine } from "@/features/cart/cart-line";
import { SavedProduct } from "@/features/cart/saved-product";
import { cartPath, formatPaise, guestCartPath, parseCart, parseWishlist, wishlistPath } from "@/lib/api/customer";

export function SavedProducts({ kind }: { kind: "wishlist" | "cart" }) {
  const { session } = useSession();
  // Signed-out visitors keep a guest cart; the wishlist still needs an account.
  if (kind === "cart" && session.status === "guest") return <Cart key="guest" base={guestCartPath} />;
  return <CustomerOnly next={"/" + kind} prompt={"Sign in to view your " + kind}
    ownerMessage={"A customer account is required to use the " + kind + "."}
    fallback={<SavedItemsPlaceholder kind={kind} />}>
    {kind === "wishlist" ? <Wishlist /> : <Cart base={cartPath} />}
  </CustomerOnly>;
}

function SavedItemsPlaceholder({ kind }: { kind: "wishlist" | "cart" }) {
  if (kind === "wishlist") return <div className="saved-items wishlist-items">
    <LoadingRows label="Loading your wishlist" variant="wishlist" />
  </div>;
  return <div className="saved-items shopping-cart-grid">
    <LoadingRows label="Loading your cart" variant="cart" />
    <div className="shopping-summary grid gap-3" aria-hidden="true">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-full" />
    </div>
  </div>;
}

function Wishlist() {
  const resource = useCustomerResource("wishlist.list", wishlistPath, parseWishlist);
  const [message, setMessage] = useState("");

  async function remove(slug: string) {
    setMessage("");
    if (await resource.write("wishlist.update", wishlistPath + "/" + slug, "DELETE")) {
      setMessage("Part removed from your wishlist.");
    }
  }

  return <section className="customer-section saved-items wishlist-items" aria-labelledby="saved-parts-title">
    <h2 id="saved-parts-title" className="sr-only">Saved parts</h2>
    <ActionConfirmation message={message} />
    {resource.loading && <LoadingRows label="Loading your wishlist" variant="wishlist" />}
    <ApiFeedback error={resource.error} retry={resource.retry} next="/wishlist" />
    {resource.data && (resource.data.length === 0
      ? <StatePanel title="No parts set aside." description="Save a part and it waits here until you’re ready." actions={
        <Button asChild><Link href="/catalog">See all parts</Link></Button>
      } />
      : <ul className="customer-list saved-items-list">{resource.data.map((product) => (
        <li className="customer-item saved-item" key={product.slug}>
          <div className="wishlist-item-main">
            <SavedProduct product={product} />
            <Button variant="ghost" size="sm" disabled={resource.pending} onClick={() => { void remove(product.slug); }}>
              {resource.pending && resource.writeTarget === wishlistPath + "/" + product.slug ? "Removing…" : "Remove"}
              <span className="sr-only"> {product.name ?? product.slug} from wishlist</span>
            </Button>
          </div>
          {resource.writeTarget === wishlistPath + "/" + product.slug && (
            <ApiFeedback error={resource.writeError} next="/wishlist" focus />
          )}
        </li>
      ))}</ul>)}
  </section>;
}

function Cart({ base }: { base: string }) {
  const guest = base === guestCartPath;
  const updateOperation = guest ? "guest_cart.update" : "cart.update";
  const resource = useCustomerResource(guest ? "guest_cart.list" : "cart.list", base, parseCart);
  const [message, setMessage] = useState("");
  const cart = resource.data;
  const blocked = cart?.items.filter((line) => line.status === "unavailable") ?? [];

  async function remove(slug: string) {
    setMessage("");
    if (await resource.write(updateOperation, base + "/" + slug, "DELETE")) {
      setMessage("Part removed from your cart.");
    }
  }

  return <section className="customer-section saved-items" aria-labelledby="cart-items-title">
    <h2 id="cart-items-title" className="sr-only">Cart items</h2>
    <ActionConfirmation message={message} />
    {resource.loading && <SavedItemsPlaceholder kind="cart" />}
    <ApiFeedback error={resource.error} retry={resource.retry} next="/cart" />
    {cart && (cart.items.length === 0 ? (
      <StatePanel title="Nothing on the bench yet." description="Pick a part that fits your bike and it lands here." actions={
        <Button asChild><Link href="/catalog">See all parts</Link></Button>
      } />
    ) : (
      <div className="shopping-cart-grid">
        <ul className="customer-list saved-items-list">
          {cart.items.map((line) => (
            <CartLine key={line.product.slug} line={line} pending={resource.pending}
              error={resource.writeTarget === base + "/" + line.product.slug ? resource.writeError : undefined}
              update={(quantity) => {
                setMessage("");
                return resource.write(updateOperation, base + "/" + line.product.slug, "PUT", { quantity });
              }}
              remove={() => remove(line.product.slug)}
            />
          ))}
        </ul>
        <aside className="shopping-summary cart-summary" aria-labelledby="cart-summary-title">
          <h2 id="cart-summary-title">Cart summary</h2>
          <div className="cart-summary-action">
            <dl className="cart-subtotal"><dt>Parts subtotal</dt><dd><strong>{formatPaise(cart.subtotalPaise)}</strong></dd></dl>
            {blocked.length === 0 && (resource.pending
              ? <Button disabled>{guest ? "Sign in to check out" : "Go to checkout"}</Button>
              : guest ? <Button asChild><Link href={"/login?next=" + encodeURIComponent("/checkout")}>Sign in to check out</Link></Button>
              : <Button asChild><Link href="/checkout">Go to checkout</Link></Button>)}
          </div>
          {guest && <p className="field-help">Your cart stays put when you sign in or create an account.</p>}
          {blocked.length > 0 && <Alert variant="warning" role="note" className="cart-line-notice">
            <p><strong>Update your cart before checkout</strong></p>
            <ul className="cart-blocked-items">
              {blocked.map(({ product }) => <li key={product.slug}>
                <a href={`#cart-item-${product.slug}`}>{product.name ?? product.slug}</a>
              </li>)}
            </ul>
            <p>These parts aren’t included in the subtotal. Reduce the quantity where possible or remove them to continue.</p>
          </Alert>}
        </aside>
      </div>
    ))}
  </section>;
}
