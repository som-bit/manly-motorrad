"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { newPasswordError, signInDestination, type PublicUser } from "@/lib/auth";
import { AuthError, authRequest } from "@/lib/auth-client";
import { LogoutButton, useSession } from "@/components/auth-session";

type FormKind = "login" | "owner" | "signup" | "forgot" | "reset";
function FormErrors({ error }: { error: AuthError | null }) {
  if (!error) return null;
  return <div className="form-error" role="alert"><p>{error.message}</p>
    {error.fields.length > 0 && <ul>{error.fields.map((field, index) => <li key={`${field.field}-${index}`}>{field.field}: {field.message}</li>)}</ul>}
    {error.status === 429 && error.retryAfter && <p>Try again after {error.retryAfter} seconds.</p>}
  </div>;
}
function asAuthError(error: unknown) {
  return error instanceof AuthError ? error : new AuthError("Authentication service unavailable", 502);
}

export function AccountForm({ kind, next, loggedOut = false }: { kind: FormKind; next?: string; loggedOut?: boolean }) {
  const { setUser } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [success, setSuccess] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [tokenRead, setTokenRead] = useState(false);
  const fragmentRead = useRef(false);
  useEffect(() => {
    if (kind !== "reset" || fragmentRead.current) return;
    fragmentRead.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    // Consume the fragment once. The token stays only in this mounted component's memory.
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setResetToken(token); setTokenRead(true);
  }, [kind]);
  const login = kind === "login" || kind === "owner";
  const needsPassword = login || kind === "signup" || kind === "reset";
  const fields = error?.fields.map((field) => field.field) ?? [];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    setError(null); setSuccess("");
    if (kind === "signup" || kind === "reset") {
      const message = newPasswordError(value("password"));
      if (message) { setError(new AuthError("Invalid request", 400, [{ field: "password", message }])); return; }
    }
    setPending(true);
    try {
      if (login) {
        const result = await authRequest("login", "POST", { loginField: value("loginField"), password: value("password") });
        setUser(result.user);
        if (kind === "owner" && result.user?.role !== "owner") {
          setError(new AuthError("This account does not have owner access.", 403));
          return;
        }
        window.location.assign(signInDestination(next ?? null, kind === "owner" ? "/admin" : "/account"));
      } else if (kind === "signup") {
        const result = await authRequest("register", "POST", {
          username: value("username"), fullname: value("fullname"), email: value("email"), password: value("password"),
          phone: value("phone") || null, address: value("address") || null,
        });
        setUser(result.user);
        // Start a fresh navigation so the account page reads the new session.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/account");
      } else if (kind === "forgot") {
        const result = await authRequest("forgot-password", "POST", { email: value("email") });
        setSuccess(result.message);
      } else {
        const result = await authRequest("reset-password", "POST", { token: resetToken, password: value("password") });
        setResetToken(null); setUser(null); setSuccess(result.message);
      }
    } catch (error) { setError(asAuthError(error)); }
    finally { setPending(false); }
  }
  if (kind === "reset" && success) return <div role="status"><h2>Password updated.</h2><p>{success}. Sign in again to continue.</p><Link className="primary-link" href="/login">Sign in</Link></div>;
  if (kind === "reset" && !resetToken) return <div role="status"><h2>{tokenRead ? "This reset link is incomplete." : "Reading your reset link…"}</h2>{tokenRead && <><p>Request a new link to reset your password.</p><Link className="auth-text-link" href="/forgot-password">Request a reset link</Link></>}</div>;
  return <>
    <h2>{kind === "signup" ? "Create your account" : kind === "forgot" ? "Request a reset link" : kind === "reset" ? "Choose a new password" : kind === "owner" ? "Owner sign-in" : "Welcome back"}</h2>
    {loggedOut && <p role="status">You’re signed out.</p>}
    <form className="account-form" onSubmit={(event) => { void submit(event); }} aria-busy={pending}>
      <FormErrors error={error} />
      {success && <p className="form-success" role="status">{success}</p>}
      {kind === "signup" && <><label htmlFor="username">Username<input id="username" name="username" autoComplete="username" required maxLength={100} aria-invalid={fields.includes("username")} /></label><label htmlFor="fullname">Full name<input id="fullname" name="fullname" autoComplete="name" required maxLength={200} aria-invalid={fields.includes("fullname")} /></label></>}
      {(kind === "signup" || kind === "forgot") && <label htmlFor="email">Email address<input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={fields.includes("email")} /></label>}
      {login && <label htmlFor="loginField">Username or email<input id="loginField" name="loginField" autoComplete="username" required aria-invalid={fields.includes("loginField")} /></label>}
      {needsPassword && <label htmlFor="password">{kind === "reset" ? "New password" : "Password"}<input id="password" name="password" type="password" autoComplete={login ? "current-password" : "new-password"} required aria-invalid={fields.includes("password")} aria-describedby={login ? undefined : "password-help"} />{!login && <span id="password-help" className="field-help">At least 8 characters; up to 72 UTF-8 bytes. Spaces are kept.</span>}</label>}
      {kind === "signup" && <><label htmlFor="phone">Phone <span className="field-optional">Optional</span><input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} aria-invalid={fields.includes("phone")} /></label><label htmlFor="address">Address <span className="field-optional">Optional</span><textarea id="address" name="address" autoComplete="street-address" maxLength={1000} rows={3} aria-invalid={fields.includes("address")} /></label></>}
      <button className="primary-link" type="submit" disabled={pending}>{pending ? "Please wait…" : kind === "signup" ? "Create account" : kind === "forgot" ? "Send reset instructions" : kind === "reset" ? "Reset password" : "Sign in"}<span aria-hidden="true">→</span></button>
    </form>
    <div className="auth-links">
      {login && <><Link href="/forgot-password">Forgot password?</Link>{kind === "login" ? <><Link href="/signup">Create an account</Link><Link href="/owner/login">Owner sign-in</Link></> : <Link href="/login">Customer sign-in</Link>}</>}
      {(kind === "signup" || kind === "forgot") && <Link href="/login">Back to sign in</Link>}
    </div>
  </>;
}

export function ProfileForm({ user: serverUser }: { user: PublicUser }) {
  const { session, setUser } = useSession();
  const user = session.user ?? serverUser;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true); setError(null); setMessage("");
    try {
      const result = await authRequest("me", "PATCH", {
        fullname: String(data.get("fullname") ?? ""),
        phone: String(data.get("phone") ?? "") || null,
        address: String(data.get("address") ?? "") || null,
      });
      setUser(result.user); setMessage(result.message);
    } catch (error) {
      const failure = asAuthError(error);
      if (failure.status === 401) setUser(null);
      setError(failure);
    } finally { setPending(false); }
  }
  return <>
    <h2>Your profile</h2><dl className="account-identity"><dt>Username</dt><dd>{user.username}</dd><dt>Email</dt><dd>{user.email}</dd></dl>
    <form className="account-form" onSubmit={(event) => { void submit(event); }} aria-busy={pending}>
      <FormErrors error={error} />{message && <p className="form-success" role="status">{message}</p>}
      <label htmlFor="fullname">Full name<input id="fullname" name="fullname" defaultValue={user.fullname} autoComplete="name" required maxLength={200} /></label>
      <label htmlFor="phone">Phone <span className="field-optional">Optional</span><input id="phone" name="phone" defaultValue={user.phone ?? ""} type="tel" autoComplete="tel" maxLength={40} /></label>
      <label htmlFor="address">Address <span className="field-optional">Optional</span><textarea id="address" name="address" defaultValue={user.address ?? ""} autoComplete="street-address" rows={3} maxLength={1000} /></label>
      <button className="primary-link" type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}<span aria-hidden="true">→</span></button>
    </form>
    <div className="auth-links">{user.role === "owner" && <Link href="/admin">Open workshop</Link>}<Link href="/forgot-password">Reset your password</Link></div><LogoutButton />
  </>;
}
