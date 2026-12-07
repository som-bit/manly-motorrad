"use client";

import Link from "next/link";
import { LoadingRows } from "@/components/storefront-state";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ActionConfirmation, ApiFeedback, fieldError, useCustomerResource } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import type { AuthError } from "@/lib/auth-client";
import { logBrowserEvent } from "@/lib/browser-api";
import { addressesPath as path, checkoutAddressManager, parseAddresses, type AddressInput, type SavedAddress } from "@/lib/customer-api";
import { indianMobileHelp, indianMobilePattern, pincodePattern } from "@/lib/storefront-validation";

type AddressField = {
  name: keyof AddressInput; label: string; maxLength: number; optional?: boolean; autoComplete?: string;
  type?: string; inputMode?: "numeric"; pattern?: string; hint?: string;
};
const fields: readonly AddressField[] = [
  { name: "label", label: "Label", maxLength: 50, optional: true },
  { name: "recipientName", label: "Recipient name", maxLength: 200, autoComplete: "shipping name" },
  { name: "phone", label: "Mobile number", maxLength: 13, autoComplete: "shipping tel", type: "tel",
    pattern: indianMobilePattern, hint: indianMobileHelp },
  { name: "addressLine1", label: "Address line 1", maxLength: 250, autoComplete: "shipping address-line1" },
  { name: "addressLine2", label: "Address line 2", maxLength: 250, autoComplete: "shipping address-line2", optional: true },
  { name: "landmark", label: "Landmark", maxLength: 150, optional: true },
  { name: "locality", label: "Locality", maxLength: 150 },
  { name: "cityOrDistrict", label: "City or district", maxLength: 150, autoComplete: "shipping address-level2" },
  { name: "stateOrUnionTerritory", label: "State or union territory", maxLength: 150, autoComplete: "shipping address-level1" },
  { name: "pincode", label: "PIN code", maxLength: 6, autoComplete: "shipping postal-code", inputMode: "numeric",
    pattern: pincodePattern, hint: "Enter a six-digit PIN code starting with 1–9." },
];

const fieldLabels = Object.fromEntries(fields.map(({ name, label }) => [name, label]));

type Editor = { kind: "add" } | { kind: "edit" | "delete"; address: SavedAddress };

export function SavedAddresses({ returnToCheckout = false }: { returnToCheckout?: boolean }) {
  const resource = useCustomerResource("account.addresses.list", path, parseAddresses);
  const next = returnToCheckout ? checkoutAddressManager : "/account";
  const [editor, setEditor] = useState<Editor | null>(null);
  const [message, setMessage] = useState("");
  const openingButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!editor && restoreFocus.current) {
      restoreFocus.current = false;
      openingButton.current?.focus();
    }
  }, [editor]);

  function open(next: Editor, trigger: HTMLButtonElement) {
    openingButton.current = trigger;
    resource.clearWriteError();
    setMessage("");
    setEditor(next);
  }

  function cancel() {
    if (resource.pending) return;
    restoreFocus.current = true;
    resource.clearWriteError();
    setEditor(null);
  }

  async function save(body: AddressInput) {
    const address = editor?.kind === "edit" ? editor.address : undefined;
    logBrowserEvent("address.save_attempt");
    if (await resource.write("account.addresses.save", address ? path + "/" + address.id : path, address ? "PATCH" : "POST", body)) {
      setEditor(null);
      setMessage(address ? "Address updated." : "Address added.");
    }
  }

  async function remove(address: SavedAddress) {
    if (await resource.write("account.addresses.remove", path + "/" + address.id, "DELETE")) {
      setEditor(null);
      setMessage("Address removed.");
    }
  }

  async function setDefault(address: SavedAddress) {
    setMessage("");
    if (await resource.write("account.addresses.default", path + "/" + address.id + "/default", "PUT")) {
      setMessage("Default address updated.");
    }
  }

  return (
    <section className="customer-surface address-book" aria-labelledby="saved-addresses-title">
      <div className="customer-section-heading">
        <h2 id="saved-addresses-title">Saved addresses</h2>
        <div className="storefront-actions">
          {returnToCheckout && (resource.pending
            ? <Button variant="outline" disabled>Back to checkout</Button>
            : <Button asChild variant="outline"><Link href="/checkout">Back to checkout</Link></Button>)}
          {resource.data && <Button variant="outline" disabled={Boolean(editor) || resource.pending}
            onClick={(event) => open({ kind: "add" }, event.currentTarget)}>Add an address</Button>}
        </div>
      </div>
      <ActionConfirmation message={message} />
      {resource.loading && <LoadingRows label="Loading saved addresses" count={1} variant="address" />}
      <ApiFeedback error={resource.error} retry={resource.retry} next={next} />
      {!editor && <ApiFeedback error={resource.writeError} next={next} focus />}
      {resource.data?.length === 0 && !editor && <p className="customer-empty-note">You haven’t saved any addresses yet.</p>}
      {editor?.kind === "add" && <AddressForm pending={resource.pending} error={resource.writeError} next={next} save={save} cancel={cancel} />}
      {resource.data && resource.data.length > 0 && (
        <ul className="customer-list">
          {resource.data.map((address) => {
            const name = address.label || address.recipientName;
            const active = editor && editor.kind !== "add" && editor.address.id === address.id ? editor.kind : null;
            return (
              <li key={address.id} className="customer-item address-card">
                <div className="customer-section-heading">
                  <h3>{name}</h3>
                  {address.isDefault && <span className="default-address">Default address</span>}
                </div>
                <address>
                  {address.label && <>{address.recipientName}<br /></>}
                  {address.addressLine1}<br />
                  {address.addressLine2 && <>{address.addressLine2}<br /></>}
                  {address.landmark && <>{address.landmark}<br /></>}
                  {address.locality}, {address.cityOrDistrict}<br />
                  {address.stateOrUnionTerritory} {address.pincode}, {address.country}<br />
                  {address.phone}
                </address>
                <div className="storefront-actions">
                  <Button variant="outline" disabled={Boolean(editor) || resource.pending}
                    onClick={(event) => open({ kind: "edit", address }, event.currentTarget)}>Edit<span className="sr-only"> {name}</span></Button>
                  {!address.isDefault && <Button variant="ghost" disabled={Boolean(editor) || resource.pending}
                    onClick={() => { void setDefault(address); }}>Set as default<span className="sr-only"> for {name}</span></Button>}
                  <Button variant="ghost" disabled={Boolean(editor) || resource.pending}
                    onClick={(event) => open({ kind: "delete", address }, event.currentTarget)}>Remove<span className="sr-only"> {name}</span></Button>
                </div>
                {active === "edit" && <AddressForm address={address} pending={resource.pending} error={resource.writeError} next={next} save={save} cancel={cancel} />}
                {active === "delete" && (
                  <section className="address-editor" aria-labelledby="address-remove-title"
                    onKeyDown={(event) => { if (event.key === "Escape") cancel(); }}>
                    <EditorTitle id="address-remove-title">Remove saved address?</EditorTitle>
                    <p>{name} · {address.addressLine1}</p>
                    <ApiFeedback error={resource.writeError} next={next} focus />
                    <div className="storefront-actions">
                      <Button variant="outline" disabled={resource.pending} onClick={cancel}>Cancel</Button>
                      <Button variant="destructive" disabled={resource.pending}
                        onClick={() => { void remove(address); }}>{resource.pending ? "Removing…" : "Remove address"}</Button>
                    </div>
                  </section>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function EditorTitle({ id, children }: { id: string; children: React.ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  return <h3 id={id} tabIndex={-1} ref={title}>{children}</h3>;
}

function AddressForm({ address, pending, error, next, save, cancel }: {
  address?: SavedAddress; pending: boolean; error?: AuthError; next: string;
  save: (body: AddressInput) => Promise<void>; cancel: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const read = (name: keyof AddressInput) => String(values.get(name) ?? "").trim();
    for (const field of fields) {
      if (!field.optional && !read(field.name)) {
        const input = form.elements.namedItem(field.name) as HTMLInputElement;
        input.setCustomValidity("Enter " + field.label.toLowerCase() + ".");
        input.reportValidity();
        return;
      }
    }
    void save({
      label: read("label"), recipientName: read("recipientName"), phone: read("phone"),
      addressLine1: read("addressLine1"), addressLine2: read("addressLine2"), landmark: read("landmark"),
      locality: read("locality"), cityOrDistrict: read("cityOrDistrict"),
      stateOrUnionTerritory: read("stateOrUnionTerritory"), pincode: read("pincode"),
    });
  }

  return (
    <form className="customer-form address-editor" aria-labelledby="address-editor-title" onSubmit={submit}
      onKeyDown={(event) => { if (event.key === "Escape") cancel(); }}>
      <EditorTitle id="address-editor-title">{address ? "Edit " + (address.label || address.recipientName) : "Add an address"}</EditorTitle>
      <ApiFeedback error={error} next={next} fieldLabels={fieldLabels} inlineFields focus />
      <fieldset disabled={pending} className="customer-fields" aria-busy={pending}>
        {fields.map((field) => {
          const id = "address-" + field.name;
          const message = fieldError(error, field.name);
          const descriptions = [field.hint && id + "-help", message && id + "-error"].filter(Boolean).join(" ");
          return (
            <Field key={field.name}>
              <FieldLabel htmlFor={id}>{field.label}{field.optional && <span className="field-optional"> · Optional</span>}</FieldLabel>
              <input id={id} name={field.name} defaultValue={address?.[field.name]} required={!field.optional}
                type={field.type} autoComplete={field.autoComplete} inputMode={field.inputMode}
                maxLength={field.maxLength} pattern={field.pattern} title={field.hint}
                aria-invalid={Boolean(message)} aria-describedby={descriptions || undefined}
                onChange={(event) => event.currentTarget.setCustomValidity("")} />
              {field.hint && <p className="field-help" id={id + "-help"}>{field.hint}</p>}
              {message && <FieldMessage id={id + "-error"}>{message}</FieldMessage>}
            </Field>
          );
        })}
      </fieldset>
      <p className="field-help">Country <strong>{address?.country ?? "India"}</strong></p>
      <div className="storefront-actions">
        <Button variant="outline" disabled={pending} onClick={cancel}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save address"}</Button>
      </div>
    </form>
  );
}
