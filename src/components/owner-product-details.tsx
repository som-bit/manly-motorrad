"use client";

import { useState } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { OwnerFitmentFields } from "@/components/owner-fitment-fields";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/auth-client";
import { finishLabels, weaveLabels } from "@/lib/catalog";
import { ownerFeedback, ownerRequest } from "@/lib/owner-api";
import {
  availabilityOptions, detailsDraft, detailsPatch, finishOptions, parseProductEnvelope, weaveOptions,
  type DetailsDraft, type OwnerProduct,
} from "@/lib/owner-products";

const availabilityLabels: Record<string, string> = { in_stock: "In stock", out_of_stock: "Out of stock", made_to_order: "Made to order", coming_soon: "Coming soon" };
const labels = { name: "Product name", category: "Category", description: "Description", leadTime: "Lead time", weight: "Weight", availability: "Availability" };

/** Catalogue details: every placeholder on the product page has its field here. */
export function OwnerProductDetails({ product, onChange }: { product: OwnerProduct; onChange: (product: OwnerProduct) => void }) {
  const [draft, setDraft] = useState<DetailsDraft>(() => detailsDraft(product));
  const [error, setError] = useState<AuthError | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const set = <K extends keyof DetailsDraft>(key: K, value: DetailsDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const problem = (field: string) => error?.fields.find((entry) => entry.field === field)?.message;

  async function save() {
    if (saving) return;
    const patch = detailsPatch(draft, product);
    if ("problems" in patch) {
      setError(new AuthError("Check the highlighted details.", 400, patch.problems));
      return;
    }
    setSaving(true);
    setError(null);
    setStatus("");
    try {
      const saved = await ownerRequest("owner.products.edit", `/api/owner/products/${product.id}`, parseProductEnvelope, AbortSignal.timeout(15000), patch.body);
      onChange(saved);
      setDraft(detailsDraft(saved));
      setStatus("Details saved.");
    } catch (caught) {
      setError(caught instanceof AuthError && caught.status === 409
        ? new AuthError("Someone saved this product since you opened it. Reload the page, then make your changes again.", 409)
        : caught instanceof AuthError && caught.status === 400 ? caught : ownerFeedback(caught, "We couldn’t save the details. Try again."));
    } finally {
      setSaving(false);
    }
  }

  const input = (key: "name" | "category" | "minDays" | "maxDays" | "weight") => ({
    id: key, value: draft[key], onChange: (event: { currentTarget: { value: string } }) => set(key, event.currentTarget.value),
  });

  return (
    <section className="owner-panel" aria-labelledby="details-heading">
      <h2 id="details-heading">Details</h2>
      <form className="account-form product-form" onSubmit={(event) => { event.preventDefault(); void save(); }} aria-busy={saving}>
        <ApiFeedback error={error} fieldLabels={labels} focus />
        <fieldset disabled={saving}>
          <label htmlFor="name">Product name<input {...input("name")} required maxLength={120} /></label>
          <label htmlFor="category">Category<input {...input("category")} required maxLength={100} /></label>
          <label htmlFor="description">Description <span className="field-optional">Shows as “Product details” until filled</span>
            <textarea id="description" rows={5} maxLength={2000} value={draft.description} onChange={(event) => set("description", event.currentTarget.value)} />
          </label>
          <label htmlFor="availability">Availability
            <select id="availability" value={draft.availability} onChange={(event) => set("availability", event.currentTarget.value)}>
              <option value="">Not set</option>
              {availabilityOptions.map((value) => <option key={value} value={value}>{availabilityLabels[value]}</option>)}
            </select>
          </label>
          <div className="lead-time-fields">
            <label htmlFor="minDays">Lead time from (days)<input {...input("minDays")} type="number" min="0" max="365" step="1" aria-invalid={Boolean(problem("leadTime"))} /></label>
            <label htmlFor="maxDays">Lead time to (days)<input {...input("maxDays")} type="number" min="0" max="365" step="1" aria-invalid={Boolean(problem("leadTime"))} /></label>
          </div>
          {problem("leadTime") && <p className="field-error">{problem("leadTime")}</p>}
          <fieldset className="owner-spec-fields">
            <legend>Specs <span className="field-optional">Show as “Specs coming soon” until filled</span></legend>
            <label htmlFor="weave">Weave
              <select id="weave" value={draft.weave} onChange={(event) => set("weave", event.currentTarget.value)}>
                <option value="">Not set</option>
                {weaveOptions.map((value) => <option key={value} value={value}>{weaveLabels[value]}</option>)}
              </select>
            </label>
            <label htmlFor="finish">Finish
              <select id="finish" value={draft.finish} onChange={(event) => set("finish", event.currentTarget.value)}>
                <option value="">Not set</option>
                {finishOptions.map((value) => <option key={value} value={value}>{finishLabels[value]}</option>)}
              </select>
            </label>
            <label htmlFor="weight">Weight (grams)<input {...input("weight")} type="number" min="0" max="100000" step="1" aria-invalid={Boolean(problem("weight"))} /></label>
            {problem("weight") && <p className="field-error">{problem("weight")}</p>}
          </fieldset>
          <OwnerFitmentFields entries={draft.fitment} notes={draft.fitmentNotes} problem={problem}
            onEntries={(entries) => set("fitment", entries)} onNotes={(notes) => set("fitmentNotes", notes)} />
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save details"}</Button>
        </fieldset>
        <p className="field-help" role="status" aria-live="polite">{status}</p>
      </form>
    </section>
  );
}
