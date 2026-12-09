"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/auth-session";
import { SignInLink } from "@/components/customer-resource";
import { EnquiryPhotoPicker } from "@/features/custom-orders/enquiry-photo-picker";
import { Button } from "@/components/ui/button";
import { WhatsAppOptIn } from "@/components/whatsapp-opt-in";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { enquiryHref, finishes, finishLabel, submitEnquiry, type Finish } from "@/lib/api/enquiries";
import { validateEnquiry } from "@/lib/storefront-validation";

type FormFailure = { message: string; fields: { field: string; message: string }[]; status?: number; retryAfter?: string | null };
const labels: Record<string, string> = {
  modelName: "Motorcycle model", year: "Model year", part: "Part", finish: "Finish", finishNote: "Finish details",
  notes: "Notes", photos: "Reference photos",
};
const finishHelp: Record<Finish, string> = {
  gloss_twill: "2×2 twill under a gloss UV-resistant clear.", matte_twill: "2×2 twill under a satin clear. Less glare.",
  forged_gloss: "Forged carbon, marbled, under a gloss clear.", forged_matte: "Forged carbon, marbled, under a satin clear.",
  other: "A tint, weave or finish you want matched. Describe it below.",
};

export function EnquiryForm() {
  const router = useRouter();
  const { session, reload } = useSession();
  const [whatsapp, setWhatsapp] = useState<boolean>();
  const [photos, setPhotos] = useState<File[]>([]);
  const [finish, setFinish] = useState<Finish>();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<FormFailure>();
  const submitting = useRef(false);
  const banner = useRef<HTMLDivElement>(null);
  const whatsappValue = whatsapp ?? session.user?.whatsappOptIn ?? false;
  const maxYear = new Date().getUTCFullYear() + 1;
  useEffect(() => { if (failure) banner.current?.focus(); }, [failure]);
  const fieldMessage = (field: string) => failure?.fields.find((entry) => entry.field === field)?.message;
  const invalid = (field: string) => (fieldMessage(field) ? true : undefined);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = new FormData(event.currentTarget);
    const fields = validateEnquiry(data, photos);
    if (fields.length) { setFailure({ message: "Check the highlighted details.", fields }); return; }
    for (const name of ["finishNote", "notes"]) {
      const value = String(data.get(name) ?? "").trim();
      if (!value || (name === "finishNote" && data.get("finish") !== "other")) data.delete(name); else data.set(name, value);
    }
    data.set("whatsappOptIn", String(whatsappValue));
    data.delete("photos");
    photos.forEach((photo) => data.append("photos", photo, photo.name));
    submitting.current = true;
    setPending(true);
    setFailure(undefined);
    try {
      const enquiry = await submitEnquiry(data);
      logBrowserEvent("ui.enquiry_submitted");
      router.push(enquiryHref(enquiry.id) + "?sent=1");
    } catch (error) {
      const known = error instanceof AuthError ? error : new AuthError("We couldn’t send your enquiry. Try again.", 502);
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
        <a href={`#${labels[item.field] ? item.field : "modelName"}`}>{labels[item.field] ?? "Enquiry"}: {item.message}</a>
      </li>)}</ul>}
      {failure.status === 401 && <SignInLink next="/enquiries/new" />}
    </div>}
    <fieldset disabled={pending}>
      <legend className="sr-only">Your motorcycle and part</legend>
      <div className="lead-time-fields">
        <label htmlFor="modelName">Motorcycle model
          <input id="modelName" name="modelName" required maxLength={100} autoComplete="off" placeholder="e.g. Continental GT 650"
            aria-invalid={invalid("modelName")} /></label>
        <label htmlFor="year">Model year
          <input id="year" name="year" required inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder={String(maxYear - 1)}
            aria-describedby="year-help" aria-invalid={invalid("year")} />
          <span className="field-help" id="year-help">1950 to {maxYear}.</span></label>
      </div>
      <label htmlFor="part">Part you need
        <input id="part" name="part" required maxLength={120} placeholder="e.g. Tank cover with knee recesses" aria-invalid={invalid("part")} /></label>
      <fieldset className="checkout-addresses enquiry-finishes" aria-invalid={invalid("finish")}>
        <legend id="finish">Finish</legend>
        {finishes.map((value) => <label className="checkout-address" key={value}>
          <input type="radio" name="finish" value={value} required checked={finish === value} onChange={() => setFinish(value)} />
          <span className="checkout-address-copy"><strong>{finishLabel[value]}</strong><span>{finishHelp[value]}</span></span>
        </label>)}
      </fieldset>
      {finish === "other" && <label htmlFor="finishNote">Finish details
        <input id="finishNote" name="finishNote" required maxLength={200} aria-invalid={invalid("finishNote")} /></label>}
      <label htmlFor="notes">Notes <span className="field-optional">Optional</span>
        <textarea id="notes" name="notes" rows={5} maxLength={2000} aria-describedby="notes-help" aria-invalid={invalid("notes")} />
        <span className="field-help" id="notes-help">Fitment details, aftermarket parts already fitted, or a deadline. Up to 2000 characters.</span></label>
      <EnquiryPhotoPicker photos={photos} onChange={setPhotos} error={fieldMessage("photos")} disabled={pending} />
      <WhatsAppOptIn id="enquiry-whatsapp" checked={whatsappValue} onChange={setWhatsapp} phone={session.user?.phone ?? null} linkToAccount />
      <div className="storefront-actions">
        <Button type="submit" size="lg" disabled={pending}>{pending ? "Sending enquiry…" : "Send enquiry"}</Button>
      </div>
      <p role="status" className={pending ? "field-help" : "sr-only"}>
        {pending ? "Uploading your photos and sending the enquiry. Please keep this page open." : ""}
      </p>
    </fieldset>
  </form>;
}
