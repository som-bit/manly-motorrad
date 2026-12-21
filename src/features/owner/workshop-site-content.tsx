"use client";

import { useState, type FormEvent } from "react";
import { ActionConfirmation, ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { useOwnerAction } from "@/features/owner/use-owner-action";
import { requestApi } from "@/lib/api/client";
import {
  buildSiteContentBody, contentToDraft, ownerSiteContentPath, parseSiteContent, type SiteContentData, type SiteContentDraft,
} from "@/lib/api/site-content";
import type { FieldErrors } from "@/lib/owner-product-form";

type TextKey = Exclude<keyof SiteContentDraft, "announcementOn">;
const limits: Partial<Record<TextKey, number>> = { heroTitle: 120, heroSubtitle: 300, announcementText: 200, aboutText: 5000, address: 300 };

/** One labelled text input or textarea tied to the draft. */
function TextField({ id, label, name, draft, set, errors, help, multiline = false, type = "text" }: {
  id: string; label: string; name: TextKey; draft: SiteContentDraft; set: (change: Partial<SiteContentDraft>) => void;
  errors: FieldErrors; help?: string; multiline?: boolean; type?: string;
}) {
  const props = { id, value: draft[name], maxLength: limits[name], ...invalidProps(id, errors), onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }) };
  return <>
    <label htmlFor={id}>{label} <span className="field-optional">Optional</span>
      {multiline ? <textarea rows={name === "aboutText" ? 8 : 3} {...props} /> : <input type={type} autoComplete="off" {...props} />}
    </label>
    {help && <p className="field-help">{help}</p>}
    <FieldError id={id} errors={errors} />
  </>;
}

/** Edit the wording the storefront shows: home hero, announcement bar, about, contact details and social links. */
export function WorkshopSiteContent({ initial }: { initial: SiteContentData }) {
  const [draft, setDraft] = useState<SiteContentDraft>(() => contentToDraft(initial));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const { busy, error, run, clear } = useOwnerAction("We couldn’t save the site content. Try again.");
  const set = (change: Partial<SiteContentDraft>) => { setMessage(""); setDraft((current) => ({ ...current, ...change })); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear(); setMessage("");
    const { body, errors: problems } = buildSiteContentBody(draft);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const saved = await run("owner.site_content.update", ownerSiteContentPath, "PUT", body, parseSiteContent);
    if (!saved) return;
    setDraft(contentToDraft(saved));
    setMessage("Saved. The storefront shows the new wording within a minute.");
    // Drop the storefront's cached copy so the change shows at once. Best effort: the cache also expires on its own.
    try { await requestApi("owner.revalidate", "/api/owner/revalidate", "POST"); } catch { /* expires by itself */ }
  }
  // The API names fields like "hero.title"; the inputs use "hero-title".
  const apiErrors = Object.fromEntries((error?.fields ?? []).map(({ field, message: text }) => [field.replace(/[._]/g, "-").replace(/^(contact|social)-/, "$1-").replace(/-linkUrl$/, "-link"), text]));
  const shown: FieldErrors = { ...apiErrors, ...errors };
  const field = { draft, set, errors: shown };

  return <form className="customer-form owner-edit-form customer-surface" noValidate aria-busy={busy} onSubmit={(event) => { void submit(event); }}>
    <p className="field-help">Leave a box empty to keep the storefront’s own wording. Everything here is shown as plain text.</p>
    <fieldset disabled={busy}>
      <legend>Home hero</legend>
      <TextField id="hero-title" label="Headline" name="heroTitle" {...field} help="Replaces the big home headline." />
      <TextField id="hero-subtitle" label="Subtitle" name="heroSubtitle" multiline {...field} />
    </fieldset>
    <fieldset disabled={busy}>
      <legend>Announcement bar</legend>
      <label className="field-check" htmlFor="announcement-on">
        <input id="announcement-on" type="checkbox" checked={draft.announcementOn} onChange={(event) => set({ announcementOn: event.target.checked })} />
        Show the announcement bar on every page
      </label>
      <TextField id="announcement-text" label="Announcement" name="announcementText" {...field} />
      <TextField id="announcement-link" label="Link" name="announcementLink" {...field} help="An https:// link or a page on this site, such as /catalog." />
    </fieldset>
    <fieldset disabled={busy}>
      <legend>About</legend>
      <TextField id="about-text" label="About text" name="aboutText" multiline {...field} help="Shown on the About page. A blank line starts a new paragraph." />
    </fieldset>
    <fieldset disabled={busy}>
      <legend>Contact details</legend>
      <TextField id="contact-email" label="Email" name="email" type="email" {...field} />
      <TextField id="contact-phone" label="Phone and WhatsApp" name="phone" type="tel" {...field} help="International format, for example +91 70477 24530." />
      <TextField id="contact-address" label="Address" name="address" multiline {...field} />
    </fieldset>
    <fieldset disabled={busy}>
      <legend>Social links</legend>
      <TextField id="social-instagram" label="Instagram" name="instagram" type="url" {...field} />
      <TextField id="social-youtube" label="YouTube" name="youtube" type="url" {...field} />
      <TextField id="social-facebook" label="Facebook" name="facebook" type="url" {...field} />
    </fieldset>
    <ApiFeedback error={error} next="/admin/site-content" />
    <ActionConfirmation message={message} />
    <div><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button></div>
  </form>;
}
