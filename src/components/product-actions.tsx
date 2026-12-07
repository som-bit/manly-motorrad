"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { useSession } from "@/components/auth-session";
import { cartBlockMessage, cartPath, cartWriteError, guestCartPath, parseCart } from "@/lib/customer-api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { WishlistControls, WishlistToggle } from "@/components/wishlist-control";

export function ProductActions({ slug, name, next, canAddToCart }: {
  slug: string; name: string; next: string; canAddToCart: boolean;
}) {
  const { session } = useSession();
  if (session.user?.role === "owner") return null;
  return <section className="product-actions" aria-label="Wishlist and cart">
    <CartAction slug={slug} next={next} canAddToCart={canAddToCart} />
    <WishlistControls next={next}>
      <WishlistToggle slug={slug} name={name} next={next} showDestination />
    </WishlistControls>
  </section>;
}

/** Add to cart with the storefront's eligibility, session and cart states (also used by the home anatomy cards). */
export function CartAction({ slug, next, canAddToCart, compact = false }: { slug: string; next: string; canAddToCart: boolean; compact?: boolean }) {
  const { session } = useSession();
  if (session.user?.role === "owner") return null;
  if (!canAddToCart) return <p className="field-help">This part is unavailable to add to cart.</p>;
  if (session.status === "error") return null;
  if (session.status === "loading") return <CartActionLoading label="Checking your session" />;
  // Signed-out visitors use the guest cart; it merges into the account cart at sign-in.
  return session.user
    ? <AddToCart key={session.user.id + slug} slug={slug} next={next} base={cartPath} compact={compact} />
    : <AddToCart key={"guest" + slug} slug={slug} next={next} base={guestCartPath} compact={compact} />;
}

function CartActionLoading({ label }: { label: string }) {
  return <div role="status"><span className="sr-only">{label}</span><Skeleton className="h-12 w-36" /></div>;
}

function AddToCart({ slug, next, base, compact }: { slug: string; next: string; base: string; compact: boolean }) {
  const guest = base === guestCartPath;
  const resource = useCustomerResource(guest ? "guest_cart.list" : "cart.list", base, parseCart);
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [added, setAdded] = useState(false);
  const line = resource.data?.items.find((item) => item.product.slug === slug);
  const rejected = resource.writeError && [400, 403, 404, 409, 422].includes(resource.writeError.status);

  async function add() {
    setAdded(false);
    if (await resource.write(guest ? "guest_cart.update" : "cart.update", base + "/" + slug, "PUT", { quantity: 1 })) setAdded(true);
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
    {line && added && <ActionConfirmation message={line.status === "available" ? "Added to your cart." : "Added to your cart. " + cartBlockMessage(line.reason)}>
      <Button asChild variant={line.status === "available" ? "default" : "outline"}><Link href="/cart">View cart</Link></Button>
    </ActionConfirmation>}
    {line?.status === "available" && !added && <Button asChild variant="outline"><Link href="/cart">In your cart · View cart</Link></Button>}
    {!line && resource.data && !resource.writeError && !refreshing && <Button className="product-cart-primary" size={compact ? "default" : "lg"} disabled={resource.pending}
      onClick={() => { void add(); }}>
      {resource.pending ? "Adding…" : "Add to cart"}
    </Button>}
  </div>;
}
