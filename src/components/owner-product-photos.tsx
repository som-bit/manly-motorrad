"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlaceholder } from "@/components/content-placeholder";
import { ApiFeedback } from "@/components/customer-resource";
import { OwnerPhotoUpload } from "@/components/owner-photo-upload";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/auth-client";
import { ownerFeedback, ownerRequest } from "@/lib/owner-api";
import { parseProductEnvelope, type OwnerProduct } from "@/lib/owner-products";

/** Gallery editor: upload, reorder, choose the cover (first photo) and remove photos. */
export function OwnerProductPhotos({ product, onChange }: { product: OwnerProduct; onChange: (product: OwnerProduct) => void }) {
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [status, setStatus] = useState("");
  const kept = useRef(previews);
  useEffect(() => { kept.current = previews; }, [previews]);
  useEffect(() => () => Object.values(kept.current).forEach((url) => URL.revokeObjectURL(url)), []);
  const photos = product.photos;
  const published = product.state === "published";

  async function send(operation: string, path: string, method: "PUT" | "DELETE", body: object | undefined, done: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await ownerRequest(operation, path, parseProductEnvelope, AbortSignal.timeout(15000), body, method));
      setStatus(done);
    } catch (caught) {
      setError(caught instanceof AuthError && caught.status === 409 ? caught : ownerFeedback(caught, "We couldn’t save the photo change. Reload and try again."));
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  function move(from: number, to: number, done: string) {
    const ids = photos.map((photo) => photo.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    void send("owner.images.order", `/api/owner/products/${product.id}/images/order`, "PUT", { imageIds: ids }, done);
  }

  return (
    <section className="owner-panel" aria-labelledby="photos-heading">
      <h2 id="photos-heading">Photos</h2>
      <ApiFeedback error={error} focus />
      {photos.length === 0 && <div className="owner-photo-empty"><ImagePlaceholder /></div>}
      {photos.length > 0 && <ol className="owner-photo-grid" aria-busy={busy}>
        {photos.map((photo, index) => {
          const src = previews[photo.id] ?? (published ? photo.url : null);
          const name = `photo ${index + 1}`;
          return (
            <li key={photo.id}>
              <div className="owner-photo-frame">
                {/* eslint-disable-next-line @next/next/no-img-element -- owner preview; blob or same-origin proxy URL */}
                {src ? <img src={src} alt={photo.alt} /> : <ImagePlaceholder label="Shows once published" />}
                {index === 0 && <span className="owner-cover-badge">Cover</span>}
              </div>
              <p className="owner-photo-alt">{photo.alt}</p>
              <div className="owner-photo-actions">
                <Button type="button" variant="outline" size="sm" disabled={busy || index === 0} aria-label={`Move ${name} earlier`}
                  onClick={() => move(index, index - 1, `Moved ${name} earlier.`)}><span aria-hidden="true">←</span></Button>
                <Button type="button" variant="outline" size="sm" disabled={busy || index === photos.length - 1} aria-label={`Move ${name} later`}
                  onClick={() => move(index, index + 1, `Moved ${name} later.`)}><span aria-hidden="true">→</span></Button>
                {index > 0 && <Button type="button" variant="outline" size="sm" disabled={busy}
                  onClick={() => move(index, 0, `${name[0].toUpperCase()}${name.slice(1)} is now the cover.`)}>Make cover</Button>}
                {confirming === photo.id ? <>
                  <Button type="button" variant="destructive" size="sm" disabled={busy}
                    onClick={() => { void send("owner.images.delete", `/api/owner/products/${product.id}/images/${photo.id}`, "DELETE", undefined, `Removed ${name}.`); }}>Confirm remove</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(null)}>Keep</Button>
                </> : <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setConfirming(photo.id)}>Remove</Button>}
              </div>
            </li>
          );
        })}
      </ol>}
      <OwnerPhotoUpload product={product} onUploaded={(next, added) => { setPreviews((current) => ({ ...current, ...added })); onChange(next); }} />
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
    </section>
  );
}
