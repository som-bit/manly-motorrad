"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/auth-session";
import { SignInLink } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { ReturnPhotoPicker } from "@/features/returns/return-photo-picker";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { orderHref } from "@/lib/api/orders";
import {
  maxReturnComment, returnReasonLabel, returnReasons, submitReturn, validateReturn, type ReturnEligibility, type ReturnFieldError,
} from "@/lib/api/returns";

type Failure = { message: string; fields: ReturnFieldError[]; status?: number; retryAfter?: string | null };
const labels: Record<string, string> = {
  items: "Items", reason: "Reason", comment: "Comment", photos: "Photos", packagingAcknowledged: "Packaging",
};
const anchors: Record<string, string> = { items: "return-items", reason: "reason", comment: "comment", photos: "photos", packagingAcknowledged: "packaging" };

/** The return request form. The backend re-checks everything; this only catches mistakes early. */
export function ReturnForm({ eligibility }: { eligibility: ReturnEligibility }) {
  const router = useRouter();
  const { reload } = useSession();
  const returnable = eligibility.items.filter((item) => item.returnableQuantity > 0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [packaging, setPackaging] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const submitting = useRef(false);
  const banner = useRef<HTMLDivElement>(null);
  useEffect(() => { if (failure) banner.current?.focus(); }, [failure]);
  const message = (field: string) => failure?.fields.find((entry) => entry.field === field)?.message;
  const invalid = (field: string) => (message(field) ? true : undefined);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = validateReturn({ quantities, reason, comment, photos, packaging, eligibility });
    if (fields.length) { setFailure({ message: "Check the highlighted details.", fields }); return; }
    const data = new FormData();
    data.set("reason", reason);
    if (comment.trim()) data.set("comment", comment.trim());
    data.set("items", JSON.stringify(returnable.filter((item) => (quantities[item.slug] ?? 0) > 0)
      .map((item) => ({ slug: item.slug, quantity: quantities[item.slug] }))));
    data.set("packagingAcknowledged", "true");
    photos.forEach((photo) => data.append("photos", photo, photo.name));
    submitting.current = true;
    setPending(true);
    setFailure(undefined);
    try {
      await submitReturn(eligibility.orderId, data);
      logBrowserEvent("ui.return_submitted");
      router.push(orderHref(eligibility.orderId) + "?returned=1");
    } catch (error) {
      const known = error instanceof AuthError ? error : new AuthError("We couldn’t send your return request. Try again.", 502);
      if (known.status === 401) void reload();
      setFailure({ message: known.message, fields: known.fields, status: known.status, retryAfter: known.retryAfter });
      setPending(false);
    } finally {
      submitting.current = false;
    }
  }

  return <form className="account-form product-form enquiry-form shopping-summary checkout-panel" noValidate aria-busy={pending}
    onSubmit={(event) => { void send(event); }}>
    {failure && <div className="form-error" role="alert" tabIndex={-1} ref={banner}>
      <p>{failure.message}</p>
      {failure.status === 429 && failure.retryAfter && <p>Try again after {failure.retryAfter} seconds.</p>}
      {failure.fields.length > 0 && <ul>{failure.fields.map((item, index) => <li key={`${item.field}-${index}`}>
        <a href={`#${anchors[item.field] ?? "reason"}`}>{labels[item.field] ?? "Return"}: {item.message}</a>
      </li>)}</ul>}
      {failure.status === 401 && <SignInLink next={`/orders/${eligibility.orderId}/return`} />}
    </div>}
    <fieldset disabled={pending}>
      <legend className="sr-only">Return request</legend>
      <fieldset className="checkout-addresses" id="return-items" aria-invalid={invalid("items")}>
        <legend>What are you returning?</legend>
        {returnable.map((item) => <div className="checkout-address" key={item.slug}>
          <span className="checkout-address-copy">
            <strong>{item.name}</strong>
            <span>Ordered {item.orderedQuantity}, up to {item.returnableQuantity} can be returned.</span>
          </span>
          <label htmlFor={`qty-${item.slug}`}>Quantity to return
            <input id={`qty-${item.slug}`} type="number" inputMode="numeric" min={0} max={item.returnableQuantity} step={1}
              value={quantities[item.slug] ?? 0}
              onChange={(event) => setQuantities({ ...quantities, [item.slug]: Math.max(0, Math.floor(Number(event.currentTarget.value) || 0)) })} />
          </label>
        </div>)}
        {message("items") && <span className="field-error">{message("items")}</span>}
      </fieldset>
      <label htmlFor="reason">Reason
        <NativeSelect id="reason" value={reason} onChange={(event) => setReason(event.currentTarget.value)} aria-invalid={invalid("reason")}>
          <option value="">Choose a reason</option>
          {returnReasons.map((value) => <option key={value} value={value}>{returnReasonLabel[value]}</option>)}
        </NativeSelect>
        {message("reason") && <span className="field-error">{message("reason")}</span>}
      </label>
      <label htmlFor="comment">Comment <span className="field-optional">Optional</span>
        <textarea id="comment" rows={4} maxLength={maxReturnComment} value={comment} onChange={(event) => setComment(event.currentTarget.value)}
          aria-describedby="comment-help" aria-invalid={invalid("comment")} />
        <span className="field-help" id="comment-help">Tell us what is wrong. Up to {maxReturnComment} characters.</span>
        {message("comment") && <span className="field-error">{message("comment")}</span>}
      </label>
      <ReturnPhotoPicker photos={photos} onChange={setPhotos} error={message("photos")} disabled={pending} />
      <div className="grid gap-1">
        <label htmlFor="packaging" className="check-row">
          <input id="packaging" type="checkbox" checked={packaging} aria-describedby="packaging-help" aria-invalid={invalid("packagingAcknowledged")}
            onChange={(event) => setPackaging(event.currentTarget.checked)} />
          <span>I will send the part back in its proper original packaging</span>
        </label>
        <p id="packaging-help" className="field-help">Required. Pack it the way it arrived so it is not damaged on the way back.</p>
        {message("packagingAcknowledged") && <span className="field-error">{message("packagingAcknowledged")}</span>}
      </div>
      <p className="field-help">Return shipping is paid by Manly Motorrad. You do not pay to send the part back.</p>
      <div className="storefront-actions">
        <Button type="submit" size="lg" disabled={pending}>{pending ? "Sending return request…" : "Send return request"}</Button>
      </div>
      <p role="status" className={pending ? "field-help" : "sr-only"}>
        {pending ? "Uploading your photos and sending the return request. Please keep this page open." : ""}
      </p>
    </fieldset>
  </form>;
}
