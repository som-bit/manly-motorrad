"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { useSession } from "@/components/auth-session";
import { trackEvent } from "@/lib/analytics";
import { cartBlockMessage, cartPath, cartWriteError, guestCartPath, parseCart } from "@/lib/api/customer";
import { FinalSaleNote } from "@/components/final-sale-note";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { WishlistControls, WishlistToggle } from "@/features/cart/wishlist-control";

export function ProductActions({ slug, name, next, canAddToCart }: {
  slug: string; name: string; next: string; canAddToCart: boolean;
}) {
  const { session } = useSession();
  if (session.user?.role === "owner") return null;
  return <section className="product-actions" aria-label="Wishlist and cart">
    {session.status !== "error" && (!canAddToCart ? <p className="field-help">Not available to order online. Ask us about it.</p>
      : session.status === "loading" ? <CartActionLoading label="Checking your session" />
      // Signed-out visitors use the guest cart; it merges into the account cart at sign-in.
      : session.user ? <AddToCart key={session.user.id + slug} slug={slug} next={next} base={cartPath} />
      : <AddToCart key={"guest" + slug} slug={slug} next={next} base={guestCartPath} />)}
    {canAddToCart && (session.status === "authenticated" || session.status === "guest") && <BuyNow slug={slug} signedIn={Boolean(session.user)} />}
    <WishlistControls next={next}>
      <WishlistToggle slug={slug} name={name} next={next} showDestination />
    </WishlistControls>
    {canAddToCart && <FinalSaleNote />}
  </section>;
}

/** Buy this one part now: a checkout that leaves the cart alone. Signed-out visitors sign in first. */
function BuyNow({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const checkout = "/checkout?buyNow=" + encodeURIComponent(slug) + "&qty=1";
  return <Button asChild variant="outline" size="lg" className="product-buy-now">
    <Link href={signedIn ? checkout : "/login?next=" + encodeURIComponent(checkout)}>Buy now</Link>
  </Button>;
}

function CartActionLoading({ label }: { label: string }) {
  return <div role="status"><span className="sr-only">{label}</span><Skeleton className="h-12 w-36" /></div>;
}

function AddToCart({ slug, next, base }: { slug: string; next: string; base: string }) {
  const guest = base === guestCartPath;
  const resource = useCustomerResource(guest ? "guest_cart.list" : "cart.list", base, parseCart);
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [added, setAdded] = useState(false);
  const line = resource.data?.items.find((item) => item.product.slug === slug);
  const rejected = resource.writeError && [400, 403, 404, 409, 422].includes(resource.writeError.status);

  async function add() {
    setAdded(false);
    if (await resource.write(guest ? "guest_cart.update" : "cart.update", base + "/" + slug, "PUT", { quantity: 1 })) {
      setAdded(true);
      trackEvent("add_to_cart", { product: slug });
    }
  }

  return <div className="product-cart-action">
    {(resource.loading || refreshing) && <CartActionLoading label={refreshing ? "Checking availability" : "Checking your cart"} />}
    <ApiFeedback error={resource.error} retry={resource.retry} next={next} />
    <ApiFeedback error={cartWriteError(resource.writeError)} next={next} focus
      retry={resource.writeError && resource.writeError.status !== 401 && !rejected ? resource.retry : undefined} />
    {rejected && <Button variant="outline" onClick={() => {
      startRefresh(() => router.refresh());
      resource.retry();
    }}>Recheck availability</Button>}
    {line?.status === "unavailable" && !added && <Alert variant="warning" role="status">
      <p>{cartBlockMessage(line.reason)}</p>
      <div><Button asChild variant="outline"><Link href="/cart">Manage in cart</Link></Button></div>
    </Alert>}
    {line && added && <ActionConfirmation message={line.status === "available" ? "In the cart." : "In the cart. " + cartBlockMessage(line.reason)}>
      <Button asChild variant={line.status === "available" ? "default" : "outline"}><Link href="/cart">View cart</Link></Button>
    </ActionConfirmation>}
    {line?.status === "available" && !added && <Button asChild variant="outline"><Link href="/cart">In your cart · View cart</Link></Button>}
    {!line && resource.data && !resource.writeError && !refreshing && <Button className="product-cart-primary" size="lg" disabled={resource.pending}
      onClick={() => { void add(); }}>
      {resource.pending ? "Adding…" : "Add to cart"}
    </Button>}
  </div>;
}
