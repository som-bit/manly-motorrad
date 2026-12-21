"use client";

import { useState, type FormEvent } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { useOwnerAction } from "@/features/owner/use-owner-action";
import {
  buildCouponBody, couponKinds, couponToDraft, emptyCouponDraft, ownerCouponsPath, parseOwnerCouponRecord, type CouponDraft, type OwnerCoupon,
} from "@/lib/api/owner-coupons";
import type { FieldErrors } from "@/lib/owner-product-form";

const kindLabel = { percent: "Percent off", fixed: "Fixed amount off (rupees)" };
const fieldLabels = {
  code: "Code", kind: "Type", value: "Value", description: "Description", maxDiscountPaise: "Largest discount", minSubtotalPaise: "Minimum order",
  startsAt: "Start date", expiresAt: "Expiry date", usageLimit: "Total uses", perCustomerLimit: "Uses per customer",
};
// The API names its fields differently from the inputs; this maps them for the inline messages.
const inputFor: Record<string, string> = {
  maxDiscountPaise: "maxDiscount", minSubtotalPaise: "minSubtotal", startsAt: "startsOn", expiresAt: "expiresOn",
};

/** Create a coupon, or edit one. Code, type and value are locked after creation; the rest can change. */
export function WorkshopCouponForm({ coupon, onSaved, onCancel }: {
  coupon?: OwnerCoupon; onSaved: (coupon: OwnerCoupon, message: string) => void; onCancel: () => void;
}) {
  const editing = coupon !== undefined;
  const [draft, setDraft] = useState<CouponDraft>(() => (coupon ? couponToDraft(coupon) : emptyCouponDraft));
  const [errors, setErrors] = useState<FieldErrors>({});
  const { busy, error, run, clear } = useOwnerAction("We couldn’t save the coupon. Try again.");
  const set = (change: Partial<CouponDraft>) => setDraft((current) => ({ ...current, ...change }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    const { errors: problems, body } = buildCouponBody(draft, editing);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const saved = coupon
      ? await run("owner.coupons.update", `${ownerCouponsPath}/${coupon.id}`, "PATCH", body, parseOwnerCouponRecord)
      : await run("owner.coupons.create", ownerCouponsPath, "POST", body, parseOwnerCouponRecord);
    if (saved) onSaved(saved, editing ? `Coupon ${saved.code} saved.` : `Coupon ${saved.code} created.`);
  }
  // Show the API's own field errors beside the matching inputs too.
  const apiErrors = Object.fromEntries((error?.fields ?? []).map(({ field, message }) => [inputFor[field] ?? field, message]));
  const shown: FieldErrors = { ...apiErrors, ...errors };
  const percent = draft.kind === "percent";

  return <form className="customer-form owner-edit-form customer-surface" noValidate aria-busy={busy} onSubmit={(event) => { void submit(event); }}>
    <h2>{editing ? `Edit ${coupon.code}` : "New coupon"}</h2>
    <fieldset disabled={busy}>
      <label htmlFor="code">Code
        <input id="code" value={draft.code} readOnly={editing} autoCapitalize="characters" autoComplete="off" maxLength={32}
          {...invalidProps("code", shown)} onChange={(event) => set({ code: event.target.value })} />
      </label>
      <FieldError id="code" errors={shown} />
      <label htmlFor="kind">Type
        <NativeSelect id="kind" value={draft.kind} disabled={editing} onChange={(event) => set({ kind: event.target.value === "fixed" ? "fixed" : "percent" })}>
          {couponKinds.map((kind) => <option key={kind} value={kind}>{kindLabel[kind]}</option>)}
        </NativeSelect>
      </label>
      <label htmlFor="value">{percent ? "Percent off (1 to 100)" : "Amount off in rupees"}
        <input id="value" inputMode="decimal" value={draft.value} readOnly={editing} {...invalidProps("value", shown)}
          onChange={(event) => set({ value: event.target.value })} />
      </label>
      <FieldError id="value" errors={shown} />
      {editing && <p className="field-help">Code, type and value stay fixed so past orders stay explainable. Deactivate this coupon and create a new one to change them.</p>}
      <label htmlFor="description">Description <span className="field-optional">Optional</span>
        <input id="description" value={draft.description} maxLength={200} {...invalidProps("description", shown)}
          onChange={(event) => set({ description: event.target.value })} />
      </label>
      <FieldError id="description" errors={shown} />
      {percent && <>
        <label htmlFor="maxDiscount">Largest discount in rupees <span className="field-optional">Optional</span>
          <input id="maxDiscount" inputMode="decimal" value={draft.maxDiscount} {...invalidProps("maxDiscount", shown)}
            onChange={(event) => set({ maxDiscount: event.target.value })} />
        </label>
        <FieldError id="maxDiscount" errors={shown} />
      </>}
      <label htmlFor="minSubtotal">Minimum order in rupees <span className="field-optional">Optional</span>
        <input id="minSubtotal" inputMode="decimal" value={draft.minSubtotal} {...invalidProps("minSubtotal", shown)}
          onChange={(event) => set({ minSubtotal: event.target.value })} />
      </label>
      <FieldError id="minSubtotal" errors={shown} />
      <div className="lead-time-fields">
        <label htmlFor="startsOn">Starts <span className="field-optional">Optional</span>
          <input id="startsOn" type="date" value={draft.startsOn} {...invalidProps("startsOn", shown)} onChange={(event) => set({ startsOn: event.target.value })} />
        </label>
        <label htmlFor="expiresOn">Expires <span className="field-optional">Optional</span>
          <input id="expiresOn" type="date" value={draft.expiresOn} {...invalidProps("expiresOn", shown)} onChange={(event) => set({ expiresOn: event.target.value })} />
        </label>
      </div>
      <FieldError id="startsOn" errors={shown} />
      <FieldError id="expiresOn" errors={shown} />
      <div className="lead-time-fields">
        <label htmlFor="usageLimit">Total uses <span className="field-optional">Empty is unlimited</span>
          <input id="usageLimit" inputMode="numeric" value={draft.usageLimit} {...invalidProps("usageLimit", shown)} onChange={(event) => set({ usageLimit: event.target.value })} />
        </label>
        <label htmlFor="perCustomerLimit">Uses per customer <span className="field-optional">Empty is unlimited</span>
          <input id="perCustomerLimit" inputMode="numeric" value={draft.perCustomerLimit} {...invalidProps("perCustomerLimit", shown)}
            onChange={(event) => set({ perCustomerLimit: event.target.value })} />
        </label>
      </div>
      <FieldError id="usageLimit" errors={shown} />
      <FieldError id="perCustomerLimit" errors={shown} />
      <label className="owner-check"><input type="checkbox" checked={draft.active} onChange={(event) => set({ active: event.target.checked })} /> Active (customers can use it)</label>
      <label className="owner-check"><input type="checkbox" checked={draft.public} onChange={(event) => set({ public: event.target.checked })} /> Show in the offers list at checkout</label>
      <div className="storefront-actions">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save coupon" : "Create coupon"}</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </fieldset>
    <ApiFeedback error={error} next="/admin/coupons" fieldLabels={fieldLabels} inlineFields />
  </form>;
}
