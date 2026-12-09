"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LogoutButton, useSession } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback, fieldError } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { WhatsAppOptIn } from "@/components/whatsapp-opt-in";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { newPasswordError, type PublicUser } from "@/lib/auth";
import { AuthError, authRequest } from "@/lib/api/client";
import { indianMobileHelp, indianMobilePattern } from "@/lib/storefront-validation";

const fieldLabels = { fullname: "Full name", phone: "Mobile number" };

export function AccountProfile({ user: serverUser, children }: { user: PublicUser; children: ReactNode }) {
  const { session } = useSession();
  const user = session.user ?? serverUser;
  return (
    <div className="account-page-grid">
      <section className="customer-surface" aria-labelledby="identity-title">
        <h2 id="identity-title">Account identity</h2>
        <dl className="account-identity">
          <dt>Username</dt><dd>{user.username}</dd>
          <dt>Email</dt><dd>{user.email}</dd>
        </dl>
        <div className="storefront-actions">
          {user.role === "owner" && <Button asChild variant="outline"><Link href="/admin">Open Workshop</Link></Button>}
          <Button asChild variant="ghost"><Link href="/forgot-password">Reset password</Link></Button>
        </div>
        <LogoutButton />
      </section>
      <div className="account-page-details">
        <ProfileForm user={user} />
        <ChangePasswordForm />
        {children}
      </div>
    </div>
  );
}

function ProfileForm({ user }: { user: PublicUser }) {
  const { reload } = useSession();
  const [fullname, setFullname] = useState(user.fullname);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(user.whatsappOptIn);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [message, setMessage] = useState("");
  const submitting = useRef<AbortController | null>(null);
  useEffect(() => () => submitting.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!fullname.trim()) {
      const input = event.currentTarget.elements.namedItem("fullname") as HTMLInputElement;
      input.setCustomValidity("Enter your full name.");
      input.reportValidity();
      return;
    }
    const controller = new AbortController();
    submitting.current = controller;
    setPending(true);
    setError(null);
    setMessage("");
    try {
      const result = await authRequest("me", "PATCH", {
        accountDetails: true, fullname: fullname.trim(), phone: phone.trim(), whatsappOptIn: whatsapp,
      }, controller.signal);
      if (controller.signal.aborted) return;
      if (result.user?.id !== user.id) {
        void reload();
        return;
      }
      setFullname(result.user.fullname);
      setPhone(result.user.phone ?? "");
      setWhatsapp(result.user.whatsappOptIn);
      setMessage("Profile saved.");
      void reload();
    } catch (error) {
      if (controller.signal.aborted) return;
      const failure = error instanceof AuthError ? error : new AuthError("The account service is temporarily unavailable.", 502);
      if (failure.status === 401) void reload();
      setError(failure);
    } finally {
      if (!controller.signal.aborted) {
        submitting.current = null;
        setPending(false);
      }
    }
  }

  const nameError = fieldError(error, "fullname");
  const phoneError = fieldError(error, "phone");
  return (
    <section className="customer-surface" aria-labelledby="profile-title">
      <h2 id="profile-title">Contact details</h2>
      <ActionConfirmation message={message} />
      <ApiFeedback error={error} next="/account" fieldLabels={fieldLabels} inlineFields focus />
      <form className="customer-form" onSubmit={submit} aria-busy={pending}>
        <div className="customer-fields">
          <Field>
            <FieldLabel htmlFor="profile-name">Full name</FieldLabel>
            <input id="profile-name" name="fullname" value={fullname} autoComplete="name" required maxLength={200} readOnly={pending}
              aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "profile-name-error" : undefined}
              onChange={(event) => { event.currentTarget.setCustomValidity(""); setFullname(event.currentTarget.value); }} />
            {nameError && <FieldMessage id="profile-name-error">{nameError}</FieldMessage>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-phone">Mobile number</FieldLabel>
            <input id="profile-phone" name="phone" value={phone} type="tel" autoComplete="tel" required maxLength={13} readOnly={pending}
              pattern={indianMobilePattern} title={indianMobileHelp} aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "profile-phone-help profile-phone-error" : "profile-phone-help"}
              onChange={(event) => setPhone(event.currentTarget.value)} />
            <p id="profile-phone-help" className="field-help">{indianMobileHelp}</p>
            {phoneError && <FieldMessage id="profile-phone-error">{phoneError}</FieldMessage>}
          </Field>
        </div>
        <WhatsAppOptIn id="profile-whatsapp" checked={whatsapp} onChange={setWhatsapp} phone={phone.trim() || null} disabled={pending} />
        <div className="storefront-actions">
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</Button>
        </div>
      </form>
    </section>
  );
}

const passwordLabels = { currentPassword: "Current password", password: "New password", confirmPassword: "Confirm new password" };
const wrongCurrentPassword = "Current password is incorrect";

function ChangePasswordForm() {
  const { reload } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [changed, setChanged] = useState("");
  const submitting = useRef<AbortController | null>(null);
  useEffect(() => () => submitting.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword") ?? "");
    const password = String(data.get("password") ?? "");
    const rule = newPasswordError(password);
    const mismatch = password !== String(data.get("confirmPassword") ?? "");
    if (rule || mismatch) {
      setError(new AuthError("Check the highlighted fields.", 400, [
        ...(rule ? [{ field: "password", message: rule }] : []),
        ...(mismatch ? [{ field: "confirmPassword", message: "The new passwords don’t match." }] : []),
      ]));
      return;
    }
    const controller = new AbortController();
    submitting.current = controller;
    setPending(true);
    setError(null);
    try {
      const result = await authRequest("change-password", "POST", { currentPassword, password }, controller.signal);
      if (controller.signal.aborted) return;
      form.reset();
      setChanged(result.message || "Password changed.");
    } catch (failure) {
      if (controller.signal.aborted) return;
      const apiError = failure instanceof AuthError ? failure : new AuthError("The account service is temporarily unavailable.", 502);
      if (apiError.status === 401 && apiError.message === wrongCurrentPassword) {
        setError(new AuthError(wrongCurrentPassword, 400, [{ field: "currentPassword", message: "That isn’t your current password." }]));
      } else {
        if (apiError.status === 401) void reload();
        setError(apiError);
      }
    } finally {
      if (!controller.signal.aborted) {
        submitting.current = null;
        setPending(false);
      }
    }
  }

  // The API ends every session when the password changes, including this one.
  if (changed) return <section className="customer-surface" aria-labelledby="password-title">
    <h2 id="password-title">Change password</h2>
    <ActionConfirmation message={`${changed} You’ve been signed out on every device. Sign in again with your new password.`}>
      <Button asChild><Link href={"/login?next=" + encodeURIComponent("/account")}>Sign in again</Link></Button>
    </ActionConfirmation>
  </section>;

  const currentError = fieldError(error, "currentPassword");
  const passwordError = fieldError(error, "password");
  const confirmError = fieldError(error, "confirmPassword");
  return (
    <section className="customer-surface" aria-labelledby="password-title">
      <h2 id="password-title">Change password</h2>
      <p className="field-help">Changing your password signs you out on every device.</p>
      <ApiFeedback error={error} next="/account" fieldLabels={passwordLabels} inlineFields focus />
      <form className="customer-form" onSubmit={submit} aria-busy={pending}>
        <div className="customer-fields">
          <Field>
            <FieldLabel htmlFor="current-password">Current password</FieldLabel>
            <input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required readOnly={pending}
              aria-invalid={Boolean(currentError)} aria-describedby={currentError ? "current-password-error" : undefined} />
            {currentError && <FieldMessage id="current-password-error">{currentError}</FieldMessage>}
          </Field>
          <Field>
            <FieldLabel htmlFor="new-password">New password</FieldLabel>
            <input id="new-password" name="password" type="password" autoComplete="new-password" required readOnly={pending}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? "new-password-help new-password-error" : "new-password-help"} />
            <p id="new-password-help" className="field-help">At least 8 characters; up to 72 UTF-8 bytes. Spaces are kept.</p>
            {passwordError && <FieldMessage id="new-password-error">{passwordError}</FieldMessage>}
          </Field>
          <Field>
            <FieldLabel htmlFor="confirm-password">Confirm new password</FieldLabel>
            <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required readOnly={pending}
              aria-invalid={Boolean(confirmError)} aria-describedby={confirmError ? "confirm-password-error" : undefined} />
            {confirmError && <FieldMessage id="confirm-password-error">{confirmError}</FieldMessage>}
          </Field>
        </div>
        <div className="storefront-actions">
          <Button type="submit" disabled={pending}>{pending ? "Changing password…" : "Change password"}</Button>
        </div>
      </form>
    </section>
  );
}
