"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { formatPaise, type AppliedCoupon } from "@/lib/api/customer";

const codePattern = "[A-Za-z0-9][A-Za-z0-9_\\-]{2,31}";

type Props = {
  /** The code the server accepted in the latest quote, if any. */
  applied: AppliedCoupon | null;
  discountPaise: number;
  /** The code being checked (typed, not yet confirmed by a quote). */
  checking?: string;
  /** Why the server rejected the last code, in words. */
  rejection?: string;
  disabled?: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
};

/** Coupon entry for checkout. The server validates the code and returns the discount; nothing is computed here. */
export function CouponBox({ applied, discountPaise, checking, rejection, disabled, onApply, onRemove }: Props) {
  const [draft, setDraft] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = draft.trim();
    if (code) onApply(code);
  }
  if (applied) return <div className="coupon-box" role="status">
    <p><strong>{applied.code}</strong> applied{discountPaise > 0 && <>: you save {formatPaise(discountPaise)}</>}.</p>
    {applied.description && <p className="field-help">{applied.description}</p>}
    <div><Button variant="outline" disabled={disabled} onClick={() => { setDraft(""); onRemove(); }}>Remove code</Button></div>
  </div>;
  return <form className="coupon-box" onSubmit={submit} aria-busy={Boolean(checking)}>
    <Field>
      <FieldLabel htmlFor="coupon-code">Coupon code <span className="field-optional">Optional</span></FieldLabel>
      <div className="coupon-row">
        <input id="coupon-code" name="couponCode" value={draft} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          maxLength={32} pattern={codePattern} title="3 to 32 letters, numbers, hyphens or underscores" disabled={disabled}
          aria-invalid={rejection ? true : undefined} aria-describedby={rejection ? "coupon-error" : undefined}
          onChange={(event) => setDraft(event.currentTarget.value)} />
        <Button type="submit" variant="outline" disabled={disabled || !draft.trim() || Boolean(checking)}>
          {checking ? "Checking…" : "Apply"}
        </Button>
      </div>
      <div aria-live="polite">{rejection && <FieldMessage id="coupon-error">{rejection}</FieldMessage>}</div>
    </Field>
  </form>;
}
