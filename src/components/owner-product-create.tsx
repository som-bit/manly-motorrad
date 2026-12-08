"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ApiFeedback, fieldError } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { AuthError } from "@/lib/api/client";
import { ownerFeedback, ownerRequest } from "@/lib/api/owner";
import { parseProductEnvelope } from "@/lib/api/owner-products";

const labels = { name: "Product name", category: "Category", price: "Price" };

/** Step one of adding a part: name and category make a draft; photos and details follow in the editor. */
export function OwnerProductCreate() {
  const router = useRouter();
  const [error, setError] = useState<AuthError | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const data = new FormData(event.currentTarget);
    const price = String(data.get("price") ?? "").trim();
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const product = await ownerRequest("owner.products.create", "/api/owner/products", parseProductEnvelope,
        AbortSignal.timeout(15000), {
          name: String(data.get("name") ?? "").trim(),
          category: String(data.get("category") ?? "").trim(),
          ...(price && { price: Number(price) }),
        }, "POST");
      router.push(`/admin/products/${product.id}`);
    } catch (caught) {
      setError(caught instanceof AuthError && caught.status !== 401 && caught.status !== 403 ? caught
        : ownerFeedback(caught, "We couldn’t create the draft. Try again."));
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form className="account-form product-form" onSubmit={(event) => { void create(event); }} aria-busy={pending}>
      <ApiFeedback error={error} fieldLabels={labels} focus inlineFields next="/admin/products/new" />
      <fieldset disabled={pending}>
        <Field>
          <FieldLabel htmlFor="name">Product name</FieldLabel>
          <input id="name" name="name" required maxLength={120} aria-invalid={Boolean(fieldError(error, "name"))} />
          {fieldError(error, "name") && <FieldMessage>{fieldError(error, "name")}</FieldMessage>}
        </Field>
        <Field>
          <FieldLabel htmlFor="category">Category</FieldLabel>
          <input id="category" name="category" required maxLength={100} placeholder="e.g. Side panels" aria-invalid={Boolean(fieldError(error, "category"))} />
          <span className="field-help">Use an existing category name or enter a new one.</span>
          {fieldError(error, "category") && <FieldMessage>{fieldError(error, "category")}</FieldMessage>}
        </Field>
        <Field>
          <FieldLabel htmlFor="price">Price in INR <span className="field-optional">Optional</span></FieldLabel>
          <input id="price" name="price" type="number" min="0" max="9999999999.99" step="0.01" aria-invalid={Boolean(fieldError(error, "price"))} />
          <span className="field-help">Leave blank to show “Price on request”.</span>
          {fieldError(error, "price") && <FieldMessage>{fieldError(error, "price")}</FieldMessage>}
        </Field>
        <Button type="submit" disabled={pending}>{pending ? "Creating draft…" : "Create draft and add photos"} <span aria-hidden="true">→</span></Button>
      </fieldset>
      <p className="sr-only" role="status">{pending ? "Creating the draft" : ""}</p>
    </form>
  );
}
