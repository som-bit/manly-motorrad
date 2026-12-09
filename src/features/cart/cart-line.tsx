"use client";

import { useId, useState, type FormEvent } from "react";
import type { AuthError } from "@/lib/api/client";
import { ActionConfirmation, ApiFeedback, fieldError } from "@/components/customer-resource";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { SavedProduct } from "@/features/cart/saved-product";
import { logBrowserEvent } from "@/lib/api/browser";
import { cartBlockMessage, cartWriteError, formatPaise, type CartItem } from "@/lib/api/customer";

export function CartLine({ line, pending, error, update, remove }: {
  line: CartItem; pending: boolean; error?: AuthError;
  update: (quantity: number) => Promise<boolean>; remove: () => Promise<void>;
}) {
  const quantityId = useId();
  const name = line.product.name ?? line.product.slug;
  const blocked = line.status === "unavailable";
  const canReduce = blocked && line.reason === "insufficient_stock" && line.quantity > 1;
  const maxQuantity = canReduce ? line.quantity - 1 : 99;
  const feedback = cartWriteError(error);
  const quantityError = fieldError(feedback, "quantity");
  const [draft, setDraft] = useState<string>();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const quantityValue = draft ?? (canReduce ? "" : String(line.quantity));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    if (pending || !Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) return;
    setMessage("");
    setSaving(true);
    logBrowserEvent("cart.quantity_update");
    if (await update(quantity)) {
      setDraft(undefined);
      setMessage("Cart quantity updated.");
    }
    setSaving(false);
  }

  async function removeLine() {
    setMessage("");
    setRemoving(true);
    await remove();
    setRemoving(false);
  }

  return <li className="customer-item saved-item" id={`cart-item-${line.product.slug}`} tabIndex={-1}>
    <div className="cart-item-header">
      <SavedProduct product={line.product} showAvailability={false} />
      {!blocked && line.lineTotalPaise !== null && <p className="cart-line-total">
        <span>Line total</span> <strong>{formatPaise(line.lineTotalPaise)}</strong>
      </p>}
    </div>
    <ActionConfirmation message={message} />
    <ApiFeedback error={feedback} next="/cart" fieldLabels={{ quantity: "Quantity" }} inlineFields focus />
    {blocked && <Alert variant="warning" role="note" className="cart-line-notice">
      <p>{cartBlockMessage(line.reason)}{canReduce && " Choose a smaller quantity or remove this item."}</p>
      <p>Quantity in cart {line.quantity} · Excluded from subtotal</p>
    </Alert>}
    <div className="cart-item-controls">
      {(!blocked || canReduce) && (
        <form className="customer-form cart-quantity" onSubmit={(event) => { void submit(event); }}>
          <div className="storefront-actions cart-quantity-controls">
            <Field>
              <FieldLabel htmlFor={quantityId}>{canReduce ? "New quantity" : "Quantity"}<span className="sr-only"> for {name}</span></FieldLabel>
              <input id={quantityId} name="quantity" type="number" inputMode="numeric" required min={1} max={maxQuantity} step={1}
                value={quantityValue} readOnly={pending} aria-invalid={Boolean(quantityError)}
                aria-describedby={quantityError ? quantityId + "-error" : undefined}
                onChange={(event) => setDraft(event.currentTarget.value)} />
            </Field>
            <Button variant="outline" type="submit" disabled={pending}>
              {saving ? "Updating…" : canReduce ? "Reduce quantity" : "Update quantity"}<span className="sr-only"> for {name}</span>
            </Button>
          </div>
          {quantityError && <FieldMessage id={quantityId + "-error"}>{quantityError}</FieldMessage>}
        </form>
      )}
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => { void removeLine(); }}>
        {removing ? "Removing…" : "Remove"}<span className="sr-only"> {name} from cart</span>
      </Button>
    </div>
  </li>;
}
