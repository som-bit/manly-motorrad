"use client";

import { useState, type FormEvent } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { useOwnerAction } from "@/features/owner/use-owner-action";
import {
  ownerSettingsPath, paiseToRupees, parseShippingSettings, priceModes, readPincodes, rupeesToPaise, type ShippingSettings,
} from "@/lib/api/owner-shipping";
import type { FieldErrors } from "@/lib/owner-product-form";

const priceModeLabels = { final_inr: "Listed prices are final, in rupees (tax included)" };
const fieldLabels = {
  "shipping.priceMode": "Price mode", "shipping.flatShippingPaise": "Shipping fee", "shipping.serviceablePincodes": "PIN codes",
};

function toDraft({ priceMode, flatShippingPaise, serviceablePincodes }: ShippingSettings) {
  return {
    priceMode: priceMode ?? "",
    fee: flatShippingPaise === null ? "" : paiseToRupees(flatShippingPaise),
    allIndia: serviceablePincodes === "ALL_INDIA",
    pincodes: Array.isArray(serviceablePincodes) ? serviceablePincodes.join(", ") : "",
  };
}

export function WorkshopShippingForm({ initial }: { initial: ShippingSettings }) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const { busy, error, run, clear } = useOwnerAction("We couldn’t save shipping settings. Try again.");
  const incomplete = initial.priceMode === null || initial.flatShippingPaise === null || initial.serviceablePincodes === null;
  const [saved, setSaved] = useState(false);

  function set(change: Partial<typeof draft>) {
    setDraft((current) => ({ ...current, ...change }));
    setNotice("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    clear();
    const fee = rupeesToPaise(draft.fee);
    const pins = draft.allIndia ? "ALL_INDIA" as const : readPincodes(draft.pincodes);
    const problems: FieldErrors = {};
    if (!draft.priceMode) problems.priceMode = "Choose a price mode.";
    if (fee === null) problems.fee = "Enter an amount from 0 to 100000 rupees, with at most 2 decimals.";
    if (typeof pins === "string" && pins !== "ALL_INDIA") problems.pincodes = pins;
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const result = await run("owner.settings.update", ownerSettingsPath, "PATCH",
      { shipping: { priceMode: draft.priceMode, flatShippingPaise: fee, serviceablePincodes: pins } }, parseShippingSettings);
    if (!result) return;
    setDraft(toDraft(result));
    setSaved(true);
    setNotice("Shipping settings saved. Checkout uses them now.");
  }

  return (
    <form className="customer-form owner-edit-form" noValidate onSubmit={(event) => { void submit(event); }} aria-busy={busy}>
      {incomplete && !saved && <p>Checkout is closed until price mode, shipping fee and delivery area are all set.</p>}
      <fieldset disabled={busy}>
        <label htmlFor="priceMode">Price mode
          <select id="priceMode" value={draft.priceMode} {...invalidProps("priceMode", errors)}
            onChange={(event) => set({ priceMode: event.target.value })}>
            <option value="">Choose…</option>
            {priceModes.map((mode) => <option key={mode} value={mode}>{priceModeLabels[mode]}</option>)}
          </select>
        </label>
        <FieldError id="priceMode" errors={errors} />
        <label htmlFor="fee">Flat shipping fee in rupees (0 for free shipping)
          <input id="fee" inputMode="decimal" value={draft.fee} {...invalidProps("fee", errors)}
            onChange={(event) => set({ fee: event.target.value })} />
        </label>
        <FieldError id="fee" errors={errors} />
        <label className="owner-check">
          <input type="checkbox" checked={draft.allIndia} onChange={(event) => set({ allIndia: event.target.checked })} />
          Deliver to all of India
        </label>
        {!draft.allIndia && <>
          <label htmlFor="pincodes">PIN codes you deliver to, separated by commas or new lines
            <textarea id="pincodes" rows={5} value={draft.pincodes} {...invalidProps("pincodes", errors)}
              onChange={(event) => set({ pincodes: event.target.value })} />
          </label>
          <FieldError id="pincodes" errors={errors} />
        </>}
        <div><Button type="submit">{busy ? "Saving…" : "Save shipping"}</Button></div>
      </fieldset>
      <p role="status">{notice}</p>
      <ApiFeedback error={error} next="/admin/settings/shipping" fieldLabels={fieldLabels} />
    </form>
  );
}
