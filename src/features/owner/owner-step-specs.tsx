"use client";

import { useState } from "react";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { OwnerFitmentFields } from "@/features/owner/owner-fitment-fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { finishLabels, weaveLabels } from "@/lib/catalog";
import { ownerFeedback, ownerRequest } from "@/lib/api/owner";
import { specsDraft, specsPatch, splitErrors, type FieldErrors, type SpecsDraft } from "@/lib/owner-product-form";
import { finishOptions, parseProductEnvelope, weaveOptions, type OwnerProduct } from "@/lib/api/owner-products";

/** Step 4: the bikes it fits, then weave, finish and weight. */
export function OwnerStepSpecs({ product, onSaved }: { product: OwnerProduct; onSaved: (product: OwnerProduct, message: string) => void }) {
  const [draft, setDraft] = useState<SpecsDraft>(() => specsDraft(product));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SpecsDraft>(key: K, value: SpecsDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  async function save() {
    if (saving) return;
    const result = specsPatch(draft, product);
    setGeneral(null);
    if ("problems" in result) { setErrors(result.problems); return; }
    setErrors({});
    setSaving(true);
    try {
      const saved = await ownerRequest("owner.products.edit", `/api/owner/products/${product.id}`, parseProductEnvelope, AbortSignal.timeout(15000), result.body);
      setDraft(specsDraft(saved));
      onSaved(saved, "Fitment and specs saved.");
    } catch (caught) {
      const split = splitErrors(caught instanceof AuthError && (caught.status === 400 || caught.status === 409) ? caught : ownerFeedback(caught, "We couldn’t save fitment and specs. Try again."));
      setErrors(split.fields);
      setGeneral(split.general);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="owner-step account-form" noValidate onSubmit={(event) => { event.preventDefault(); void save(); }} aria-busy={saving}>
      {general && <Alert variant="destructive"><p>{general}</p></Alert>}
      {Object.keys(errors).length > 0 && !general && <p className="field-error" role="alert">Check the highlighted fields.</p>}
      <fieldset disabled={saving}>
        <OwnerFitmentFields entries={draft.fitment} notes={draft.fitmentNotes} errors={errors}
          onEntries={(entries) => set("fitment", entries)} onNotes={(notes) => set("fitmentNotes", notes)} />
        <fieldset className="owner-spec-fields">
          <legend>Specs <span className="field-optional">Customers see “Specs coming soon” until one is set</span></legend>
          <label htmlFor="weave">Weave
            <select id="weave" value={draft.weave} {...invalidProps("weave", errors)} onChange={(event) => set("weave", event.currentTarget.value)}>
              <option value="">Not set</option>
              {weaveOptions.map((value) => <option key={value} value={value}>{weaveLabels[value]}</option>)}
            </select>
          </label>
          <label htmlFor="finish">Finish
            <select id="finish" value={draft.finish} {...invalidProps("finish", errors)} onChange={(event) => set("finish", event.currentTarget.value)}>
              <option value="">Not set</option>
              {finishOptions.map((value) => <option key={value} value={value}>{finishLabels[value]}</option>)}
            </select>
          </label>
          <label htmlFor="weight">Weight (grams)<input id="weight" type="number" min="0" max="100000" step="1" inputMode="numeric" value={draft.weight}
            {...invalidProps("weight", errors)} onChange={(event) => set("weight", event.currentTarget.value)} /></label>
          <FieldError id="weave" errors={errors} />
          <FieldError id="finish" errors={errors} />
          <FieldError id="weight" errors={errors} />
        </fieldset>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save and continue"}</Button>
      </fieldset>
    </form>
  );
}
