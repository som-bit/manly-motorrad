"use client";

import { useState } from "react";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { AuthError } from "@/lib/api/client";
import { ownerFeedback, ownerRequest, parseSavedProductId } from "@/lib/api/owner";
import { detailsDraft, detailsPlan, splitErrors, type DetailsDraft, type FieldErrors } from "@/lib/owner-product-form";
import { availabilityOptions, parseProductEnvelope, type OwnerProduct } from "@/lib/api/owner-products";

const availabilityLabels: Record<string, string> = { in_stock: "In stock (ships from the shelf)", out_of_stock: "Out of stock", made_to_order: "Made to order", coming_soon: "Coming soon" };

/** Step 2: name, category, description, price, availability, stock and lead time. */
export function OwnerStepDetails({ product, onSaved, onRefresh }: {
  product: OwnerProduct;
  onSaved: (product: OwnerProduct, message: string) => void;
  onRefresh: (product: OwnerProduct) => void;
}) {
  const [draft, setDraft] = useState<DetailsDraft>(() => detailsDraft(product));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof DetailsDraft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const field = (key: keyof DetailsDraft) => ({ id: key, value: draft[key], ...invalidProps(key, errors),
    onChange: (event: { currentTarget: { value: string } }) => set(key, event.currentTarget.value) });

  async function save() {
    if (saving) return;
    const result = detailsPlan(draft, product);
    setGeneral(null);
    if ("problems" in result) { setErrors(result.problems); return; }
    setErrors({});
    const { price, stock, patch } = result.plan;
    if (price === null && stock === null && !patch) { onSaved(product, "Nothing to save: details are up to date."); return; }
    setSaving(true);
    const url = `/api/owner/products/${product.id}`;
    const signal = AbortSignal.timeout(20000);
    let wrote = false;
    try {
      // Price and stock first: "In stock" is refused until the stock it needs is saved.
      if (price !== null) await ownerRequest("owner.products.price", `${url}/price`, parseSavedProductId, signal, { amount: price, expectedAmount: product.price });
      wrote = price !== null;
      if (stock !== null) await ownerRequest("owner.stock", `${url}/stock`, parseSavedProductId, signal, { stock, expectedStock: product.stock });
      wrote ||= stock !== null;
      let saved = await ownerRequest("owner.products.detail", url, parseProductEnvelope, signal);
      if (patch) saved = await ownerRequest("owner.products.edit", url, parseProductEnvelope, signal, { expectedUpdatedAt: saved.updatedAt, ...patch });
      setDraft(detailsDraft(saved));
      onSaved(saved, "Details saved.");
    } catch (caught) {
      const error = caught instanceof AuthError && (caught.status === 400 || caught.status === 409) ? caught : ownerFeedback(caught, "We couldn’t save the details. Try again.");
      const split = splitErrors(error);
      setErrors(split.fields);
      setGeneral(split.general);
      // Price or stock may already be saved: keep the editor in step so a retry doesn't conflict.
      if (wrote) await ownerRequest("owner.products.detail", url, parseProductEnvelope, AbortSignal.timeout(10000)).then(onRefresh, () => undefined);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="owner-step account-form" noValidate onSubmit={(event) => { event.preventDefault(); void save(); }} aria-busy={saving}>
      {general && <Alert variant="destructive" role="alert"><p>{general}</p></Alert>}
      {Object.keys(errors).length > 0 && !general && <p className="field-error" role="alert">Check the highlighted fields.</p>}
      <fieldset disabled={saving}>
        <label htmlFor="name">Product name<input {...field("name")} required maxLength={120} /></label>
        <FieldError id="name" errors={errors} />
        <label htmlFor="category">Category<input {...field("category")} required maxLength={100} placeholder="e.g. Front fenders" /></label>
        <FieldError id="category" errors={errors} />
        <label htmlFor="description">Description <span className="field-optional">Customers see “Product details coming soon” until this is filled</span>
          <textarea id="description" rows={5} maxLength={2000} value={draft.description} {...invalidProps("description", errors)}
            onChange={(event) => set("description", event.currentTarget.value)} />
        </label>
        <FieldError id="description" errors={errors} />
        <label htmlFor="price">Price in INR <span className="field-optional">Blank shows “Price on request”</span>
          <input {...field("price")} type="number" min="0" step="0.01" inputMode="decimal" />
        </label>
        <FieldError id="price" errors={errors} />
        <label htmlFor="availability">Availability
          <select id="availability" value={draft.availability} {...invalidProps("availability", errors)} onChange={(event) => set("availability", event.currentTarget.value)}>
            <option value="">Choose…</option>
            {availabilityOptions.map((value) => <option key={value} value={value}>{availabilityLabels[value]}</option>)}
          </select>
        </label>
        <FieldError id="availability" errors={errors} />
        <label htmlFor="stock">Shelf stock <span className="field-optional">Units ready to ship; customers don’t see the number</span>
          <input {...field("stock")} type="number" min="0" max="100000" step="1" inputMode="numeric" />
        </label>
        <FieldError id="stock" errors={errors} />
        <div className="lead-time-fields">
          <label htmlFor="minDays">Lead time from (days)<input {...field("minDays")} type="number" min="0" max="365" step="1" inputMode="numeric" />
            <FieldError id="minDays" errors={errors} />
          </label>
          <label htmlFor="maxDays">Lead time to (days)<input {...field("maxDays")} type="number" min="0" max="365" step="1" inputMode="numeric" />
            <FieldError id="maxDays" errors={errors} />
          </label>
        </div>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save and continue"}</Button>
      </fieldset>
    </form>
  );
}
