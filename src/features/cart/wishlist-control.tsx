"use client";

import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { SessionServiceError, useSession } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback, SignInLink, useCustomerResource } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { parseWishlist, wishlistPath, type ProductSummary } from "@/lib/api/customer";
type WishlistResource = ReturnType<typeof useCustomerResource<ProductSummary[]>>;
const WishlistContext = createContext<WishlistResource | null>(null);

export function WishlistControls({ children, next }: { children: React.ReactNode; next: string }) {
  const { session } = useSession();
  if (session.status === "error") return <><SessionServiceError />{children}</>;
  return session.user?.role === "customer" ? <SignedInWishlist key={session.user.id} next={next}>{children}</SignedInWishlist> : children;
}

function SignedInWishlist({ children, next }: { children: React.ReactNode; next: string }) {
  const resource = useCustomerResource("wishlist.list", wishlistPath, parseWishlist);
  return <WishlistContext.Provider value={resource}>
    <ApiFeedback error={resource.error} retry={resource.retry} next={next} />
    {children}
  </WishlistContext.Provider>;
}

export function WishlistToggle({ slug, name, next, showDestination = false }: {
  slug: string; name: string; next: string; showDestination?: boolean;
}) {
  const resource = useContext(WishlistContext);
  const { session } = useSession();
  const [message, setMessage] = useState("");
  if (session.user?.role === "owner" || session.status === "error" || resource?.error) return null;
  if (session.status === "guest") return <SignInLink next={next}>Sign in to save to wishlist<span className="sr-only"> · {name}</span></SignInLink>;

  const saved = resource?.data?.some((product) => product.slug === slug) ?? false;
  const target = wishlistPath + "/" + slug;
  const current = resource?.writeTarget === target;

  async function toggle() {
    if (!resource?.data || resource.pending) return;
    setMessage("");
    if (await resource.write("wishlist.update", target, saved ? "DELETE" : "PUT")) {
      setMessage(saved ? "Removed from your wishlist." : "Saved to your wishlist.");
    }
  }

  return <div className="wishlist-actions">
    <ActionConfirmation message={message}>
      <Button asChild variant="outline"><Link href="/wishlist">View wishlist</Link></Button>
    </ActionConfirmation>
    <div className="storefront-actions">
      <Button variant={saved ? "ghost" : "outline"} disabled={!resource?.data || resource.pending}
        onClick={() => { void toggle(); }}>
        {current && resource?.pending ? "Updating wishlist…" : saved ? "Remove from wishlist" : resource?.loading || session.status === "loading" ? "Checking wishlist…" : "Save to wishlist"}
        <span className="sr-only"> · {name}</span>
      </Button>
      {showDestination && saved && !message && <Button asChild variant="outline"><Link href="/wishlist">View wishlist</Link></Button>}
    </div>
    {current && <ApiFeedback error={resource?.writeError} next={next} focus />}
  </div>;
}
