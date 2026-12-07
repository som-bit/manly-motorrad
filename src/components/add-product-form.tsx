"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchBrowserApi } from "@/lib/browser-api";
import { instagramPostUrl } from "@/lib/storefront-validation";
import { OwnerInstagramFields } from "@/components/owner-instagram-fields";

type PublishError = { message: string; fields: { field: string; message: string }[] };
type PublishState =
  | { status: "editing" }
  | { status: "publishing" }
  | { status: "error"; error: PublishError }
  | { status: "published"; slug: string };

const labels: Record<string, string> = { name: "Product name", category: "Category", description: "Description", instagramUrl: "Instagram post or Reel", instagramCredit: "Creator credit", instagramEmbedEnabled: "Instagram embed", price: "Price", availability: "Availability", stock: "Shelf stock", model: "Motorcycle model", minDays: "Minimum lead time", maxDays: "Maximum lead time", alt: "Photo description", photo: "Photo" };

export function AddProductForm() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [state, setState] = useState<PublishState>({ status: "editing" });
  const pending = state.status === "publishing";
  const error = state.status === "error" ? state.error : null;
  const submitting = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    if (state.status === "error" || state.status === "published") feedback.current?.focus();
  }, [state]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || state.status === "published") return;
    const data = new FormData(event.currentTarget);
    if (!photo || photo.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(photo.type)) {
      setState({ status: "error", error: { message: "Choose a JPEG, PNG, or WebP photo, 4 MiB or smaller.", fields: [] } });
      return;
    }
    const instagram = String(data.get("instagramUrl") ?? "").trim();
    const credit = String(data.get("instagramCredit") ?? "").trim();
    if (instagram) {
      const url = instagramPostUrl(instagram);
      if (!url) {
        setState({ status: "error", error: {
          message: "Check the Instagram link.",
          fields: [{ field: "instagramUrl", message: "Enter an HTTPS link to an Instagram post or reel." }],
        } });
        return;
      }
      data.set("instagramUrl", url);
      if (credit) data.set("instagramCredit", credit);
      else data.delete("instagramCredit");
      data.set("instagramEmbedEnabled", data.get("instagramEmbedEnabled") === "true" ? "true" : "false");
    } else {
      if (credit) {
        setState({ status: "error", error: {
          message: "Add an Instagram link or clear the creator credit.",
          fields: [{ field: "instagramUrl", message: "Creator credit is shown beside the Instagram link." }],
        } });
        return;
      }
      data.delete("instagramUrl");
      data.delete("instagramCredit");
      data.delete("instagramEmbedEnabled");
    }
    submitting.current = true;
    setState({ status: "publishing" });
    try {
      const response = await fetchBrowserApi("catalog.publish", "/api/products/publish", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "X-Requested-With": "manly-storefront" }, body: data,
        signal: AbortSignal.timeout(65000),
      });
      const result = await response.json();
      if (!response.ok) {
        setState({
          status: "error",
          error: {
            message: typeof result.message === "string" ? result.message : "Couldn’t publish the product.",
            fields: Array.isArray(result.errors) ? result.errors.filter((item: { field: string; message: string }) => item && typeof item.field === "string" && typeof item.message === "string") : [],
          },
        });
        return;
      }
      if (response.status !== 201 || result.success !== true || result.statusCode !== 201 || typeof result.data?.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result.data.slug)) throw new Error("Invalid publish response");
      setPhoto(null);
      setPreview("");
      setState({ status: "published", slug: result.data.slug });
    } catch {
      setState({
        status: "error",
        error: {
          message: "We couldn’t confirm publication. Check the catalogue before retrying; your details and photo are still here.",
          fields: [],
        },
      });
    } finally {
      submitting.current = false;
    }
  }

  if (state.status === "published") {
    return <div className="account-form publish-success">
      <div ref={feedback} tabIndex={-1} role="status">
        <h2>Product published</h2>
        <p>Your part and photo are now visible in the customer catalogue.</p>
      </div>
      <Link className="primary-link" href={`/products/${state.slug}`}>View as customer <span aria-hidden="true">→</span></Link>
      <button className="auth-secondary" type="button" onClick={() => setState({ status: "editing" })}>Add another product</button>
      <Link className="auth-text-link" href="/admin">Back to workshop</Link>
    </div>;
  }

  return <>
    <h2>Add product</h2><p>Enter the details you can confirm. Leave the price or motorcycle model blank if unknown.</p>
    <form className="account-form product-form" onSubmit={(event) => { void publish(event); }} aria-busy={pending}>
      {error && <div className="form-error" role="alert" tabIndex={-1} ref={feedback}><p>{error.message}</p>{error.fields.length > 0 && <ul>{error.fields.map((item, index) => <li key={`${item.field}-${index}`}><a href={`#${labels[item.field] ? item.field : "name"}`}>{labels[item.field] ?? item.field}: {item.message}</a></li>)}</ul>}{/session|authentication/i.test(error.message) && <Link href="/owner/login">Owner sign-in</Link>}</div>}
      <fieldset disabled={pending}>
        <label htmlFor="name">Product name<input id="name" name="name" required maxLength={120} /></label>
        <label htmlFor="category">Category<input id="category" name="category" required maxLength={100} placeholder="e.g. Side panels" /><span className="field-help">Use an existing category name or enter a new one.</span></label>
        <label htmlFor="description">Description <span className="field-optional">Optional</span><textarea id="description" name="description" rows={4} maxLength={2000} /></label>
        <OwnerInstagramFields invalidUrl={error?.fields.some((item) => item.field === "instagramUrl") ?? false}
          invalidCredit={error?.fields.some((item) => item.field === "instagramCredit") ?? false}
          invalidEmbed={error?.fields.some((item) => item.field === "instagramEmbedEnabled") ?? false} />
        <label htmlFor="price">Price in INR <span className="field-optional">Optional</span><input id="price" name="price" type="number" min="0" max="9999999999.99" step="0.01" /><span className="field-help">Leave blank to show “Price on request”.</span></label>
        <label htmlFor="availability">Availability<select id="availability" name="availability" required defaultValue=""><option value="" disabled>Select availability</option><option value="in_stock">In stock</option><option value="out_of_stock">Out of stock</option><option value="made_to_order">Made to order</option><option value="coming_soon">Coming soon</option></select></label>
        <label htmlFor="stock">Shelf stock<input id="stock" name="stock" type="number" min="0" max="100000" step="1" required /><span className="field-help">Internal quantity; customers won’t see this number. “In stock” requires at least one.</span></label>
        <label htmlFor="model">Motorcycle model <span className="field-optional">Optional</span><input id="model" name="model" maxLength={100} /><span className="field-help">Enter a verified model name. Customers will still be asked to confirm year and variant.</span></label>
        <div className="lead-time-fields"><label htmlFor="minDays">Minimum lead time (days)<input id="minDays" name="minDays" type="number" min="0" max="365" step="1" /></label><label htmlFor="maxDays">Maximum lead time (days)<input id="maxDays" name="maxDays" type="number" min="0" max="365" step="1" /></label></div>
        <p className="field-help">Optional: enter both lead times, or leave both blank if unknown.</p>
        <label htmlFor="alt">Photo description <span className="field-optional">Optional</span><input id="alt" name="alt" maxLength={150} /><span className="field-help">Describe what’s shown. Defaults to the product name.</span></label>
        <label htmlFor="photo">Product photo<input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(event) => { const file = event.currentTarget.files?.[0] ?? null; setPhoto(file); setPreview(file ? URL.createObjectURL(file) : ""); }} /><span className="field-help">JPEG, PNG, or WebP, up to 4 MiB. Use a photo you have permission to publish; it will be credited to Manly Motorrad.</span></label>
        {preview && <figure className="upload-preview corner-frame"><Image src={preview} alt="Selected product photo preview" width={640} height={480} unoptimized /><figcaption>{photo?.name} · Photo preview</figcaption></figure>}
        <button className="primary-link" type="submit" disabled={pending}>{pending ? "Uploading photo and publishing…" : "Publish product"}<span aria-hidden="true">→</span></button>
      </fieldset>
      {pending && <p role="status" className="field-help">Uploading your photo and publishing the product. Please keep this page open.</p>}
    </form><Link className="auth-text-link" href="/admin">Back to workshop</Link>
  </>;
}
