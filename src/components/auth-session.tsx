"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { AuthError, authRequest } from "@/lib/auth-client";
import { logBrowserEvent } from "@/lib/browser-api";
import { Button } from "@/components/ui/button";

type Session = { status: "loading" | "authenticated" | "guest" | "error"; user: PublicUser | null; requestId?: string };
const SessionContext = createContext<{
  session: Session; reload: () => Promise<void>; setUser: (user: PublicUser | null) => void;
} | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading", user: null });
  const pathname = usePathname();
  const requestId = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const setUser = useCallback((user: PublicUser | null) => {
    requestId.current++;
    setSession({ status: user ? "authenticated" : "guest", user });
    channel.current?.postMessage("session-changed");
  }, []);
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const result = await authRequest("me", "GET");
      if (id === requestId.current) {
        setSession({ status: result.user ? "authenticated" : "guest", user: result.user });
      }
    } catch (error) {
      if (id === requestId.current) setSession({
        status: error instanceof AuthError && error.status === 401 ? "guest" : "error",
        user: null,
        requestId: error instanceof AuthError ? error.requestId : undefined,
      });
    }
  }, []);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const sessionChannel = new BroadcastChannel("manly-storefront-session");
    channel.current = sessionChannel;
    sessionChannel.onmessage = (event) => {
      if (event.data !== "session-changed") return;
      setSession({ status: "loading", user: null });
      void reload();
    };
    return () => {
      channel.current = null;
      sessionChannel.close();
    };
  }, [reload]);

  useEffect(() => {
    const check = () => { void reload(); };
    const initialCheck = window.setTimeout(check, 0);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(initialCheck);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [pathname, reload]);
  return <SessionContext.Provider value={{ session, reload, setUser }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("Session provider required");
  return context;
}

export function AccountNavigation() {
  const { session } = useSession();
  const pathname = usePathname();
  const navigation = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [openMenuPath, setOpenMenuPath] = useState<string>();
  const menuOpen = openMenuPath === pathname;
  useEffect(() => {
    const header = navigation.current?.closest("header");
    if (!header || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const updateOffset = () => root.style.setProperty("--site-header-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
    const observer = new ResizeObserver(updateOffset);
    updateOffset();
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-header-height");
    };
  }, []);
  const accountHref = session.status === "guest" ? "/login" : "/account";
  const showShoppingLinks = session.status === "guest" || session.user?.role === "customer";
  return <nav ref={navigation} className="header-links" aria-label="Main navigation"
    onBlur={(event) => {
      if (menuOpen && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpenMenuPath(undefined);
    }}
    onKeyDown={(event) => {
      if (event.key === "Escape" && menuOpen && menuButton.current?.getClientRects().length) {
        setOpenMenuPath(undefined);
        menuButton.current.focus();
      }
    }}>
    <Button ref={menuButton} className="header-menu-toggle" variant="outline" aria-expanded={menuOpen} aria-controls={menuId}
      onClick={() => setOpenMenuPath(menuOpen ? undefined : pathname)}>{menuOpen ? "Close" : "Menu"}</Button>
    <div className="header-nav-content" id={menuId} data-open={menuOpen}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) setOpenMenuPath(undefined);
      }}>
      <div className="header-shop-links">
        <Link href="/catalog" aria-current={pathname === "/catalog" ? "page" : undefined}>Shop</Link>
        <Link href="/#fitment-title">Fitment</Link>
      </div>
      <div className="header-account-links">
        {/* Order follows the reference mock: Wishlist, Account, Cart. */}
        {showShoppingLinks && <Link href="/wishlist" aria-current={pathname === "/wishlist" ? "page" : undefined}>Wishlist</Link>}
        {session.user?.role === "owner" && <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}>Workshop</Link>}
        <Link href={accountHref} aria-current={pathname === accountHref ? "page" : undefined}>
          {session.status === "error" ? "Account unavailable" : "Account"}
        </Link>
        {session.user?.role === "customer" && <Link href="/orders"
          aria-current={pathname === "/orders" || pathname.startsWith("/orders/") ? "page" : undefined}>Orders</Link>}
        {session.user?.role === "customer" && <Link href="/enquiries"
          aria-current={pathname === "/enquiries" || pathname.startsWith("/enquiries/") || pathname.startsWith("/custom-orders/") ? "page" : undefined}>Enquiries</Link>}
        {showShoppingLinks && <Link href="/cart" aria-current={pathname === "/cart" ? "page" : undefined}>Cart</Link>}
      </div>
    </div>
  </nav>;
}

export function SessionServiceError() {
  const router = useRouter();
  const { reload, session } = useSession();
  return <section className="auth-feedback" aria-labelledby="session-error-title">
    <h2 id="session-error-title">We couldn’t check your session.</h2>
    <p>The account service is unavailable. Please try again.</p>
    <Button disabled={session.status === "loading"} onClick={() => { logBrowserEvent("ui.retry", session.requestId); void reload(); router.refresh(); }}>Retry session check</Button>
    <Link className="auth-text-link" href="/catalog">Continue browsing parts</Link>
  </section>;
}

// Also hides stale client navigation content after expiry, logout, or a role change.
export function SessionBoundary({ owner = false, children, fallback, next }: {
  owner?: boolean; children: React.ReactNode; fallback?: React.ReactNode; next?: string;
}) {
  const { session } = useSession();
  const pathname = usePathname();
  useEffect(() => {
    if (session.status === "guest") window.location.replace(`/login?next=${encodeURIComponent(next ?? pathname)}`);
  }, [session.status, pathname, next]);
  if (session.status === "error") return <SessionServiceError />;
  if (session.status !== "authenticated") return fallback ?? <p role="status">Checking your session…</p>;
  if (owner && session.user?.role !== "owner") return <AccessDenied />;
  return <Fragment key={session.user?.id}>{children}</Fragment>;
}

export function AccessDenied() {
  return <section className="auth-feedback"><h2>Access denied</h2><p>This area is available to the workshop owner.</p><Link className="auth-text-link" href="/account">Back to my account</Link><Link className="auth-text-link" href="/owner/login">Owner sign-in</Link></section>;
}

export function LogoutButton() {
  const { setUser } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setPending(true); setError("");
    try {
      await authRequest("logout", "POST");
      setUser(null);
      // A full navigation discards prefetched protected pages and client session state.
      window.location.replace("/login?loggedOut=1");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Authentication service unavailable");
      setPending(false);
    }
  }
  return <div className="logout-action"><Button variant="outline" disabled={pending} onClick={() => { void logout(); }}>{pending ? "Signing out…" : "Sign out"}</Button>{error && <p role="alert">{error}</p>}</div>;
}
