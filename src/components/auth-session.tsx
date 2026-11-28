"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { AuthError, authRequest } from "@/lib/auth-client";

type Session = { status: "loading" | "authenticated" | "guest" | "error"; user: PublicUser | null };
const SessionContext = createContext<{
  session: Session; reload: () => Promise<void>; setUser: (user: PublicUser | null) => void;
} | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading", user: null });
  const pathname = usePathname();
  const requestId = useRef(0);
  const setUser = useCallback((user: PublicUser | null) => {
    requestId.current++;
    setSession({ status: user ? "authenticated" : "guest", user });
  }, []);
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const result = await authRequest("me", "GET");
      if (id === requestId.current) setUser(result.user);
    } catch (error) {
      if (id === requestId.current) setSession({ status: error instanceof AuthError && error.status === 401 ? "guest" : "error", user: null });
    }
  }, [setUser]);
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
  return <nav className="header-links" aria-label="Main navigation">
    <Link className="catalog-link" href="/catalog">Explore parts <span aria-hidden="true">↗</span></Link>
    {session.user?.role === "owner" && <Link href="/admin">Workshop</Link>}
    <Link href={session.status === "guest" ? "/login" : "/account"}>
      {session.status === "guest" ? "Sign in" : session.status === "error" ? "Account unavailable" : "My account"}
    </Link>
  </nav>;
}

export function SessionServiceError() {
  const router = useRouter();
  const { reload, session } = useSession();
  return <section className="auth-feedback" aria-labelledby="session-error-title">
    <h2 id="session-error-title">We couldn’t check your session.</h2>
    <p>The account service is unavailable. Please try again.</p>
    <button className="primary-link" disabled={session.status === "loading"} onClick={() => { void reload(); router.refresh(); }}>Retry session check</button>
    <Link className="auth-text-link" href="/catalog">Continue browsing parts</Link>
  </section>;
}

// Also hides stale client navigation content after expiry, logout, or a role change.
export function SessionBoundary({ owner = false, children }: { owner?: boolean; children: React.ReactNode }) {
  const { session } = useSession();
  const pathname = usePathname();
  useEffect(() => {
    if (session.status === "guest") window.location.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [session.status, pathname]);
  if (session.status === "error") return <SessionServiceError />;
  if (session.status !== "authenticated") return <p role="status">Checking your session…</p>;
  if (owner && session.user?.role !== "owner") return <AccessDenied />;
  return <>{children}</>;
}

export function AccessDenied() {
  return <section className="auth-feedback"><h2>Access denied</h2><p>This area is available to the workshop owner.</p><Link className="auth-text-link" href="/account">Back to my account</Link><Link className="auth-text-link" href="/owner/login">Owner sign-in</Link></section>;
}

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setPending(true); setError("");
    try {
      await authRequest("logout", "POST");
      // A full navigation discards prefetched protected pages and client session state.
      window.location.replace("/login?loggedOut=1");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Authentication service unavailable");
      setPending(false);
    }
  }
  return <div className="logout-action"><button className="auth-secondary" type="button" disabled={pending} onClick={() => { void logout(); }}>{pending ? "Signing out…" : "Sign out"}</button>{error && <p role="alert">{error}</p>}</div>;
}
