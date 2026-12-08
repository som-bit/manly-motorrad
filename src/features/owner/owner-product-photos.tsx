"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlaceholder } from "@/components/content-placeholder";
import { ApiFeedback } from "@/components/customer-resource";
import { OwnerPhotoUpload } from "@/features/owner/owner-photo-upload";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { ownerFeedback, ownerRequest } from "@/lib/api/owner";
import { parseProductEnvelope, type OwnerProduct } from "@/lib/api/owner-products";

/**
 * Step 3, photos: upload several at once, drag (or use the arrows) to reorder, make one the cover
 * (the first photo), remove with a confirm.
 */
export function OwnerProductPhotos({ product, onSaved }: { product: OwnerProduct; onSaved: (product: OwnerProduct, message?: string) => void }) {
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [status, setStatus] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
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
      onSaved(await ownerRequest(operation, path, parseProductEnvelope, AbortSignal.timeout(15000), body, method), done);
      setStatus(done);
    } catch (caught) {
      setError(caught instanceof AuthError && caught.status === 409 ? caught : ownerFeedback(caught, "We couldn’t save the photo change. Reload and try again."));
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  function move(from: number, to: number, done: string) {
    if (from === to) return;
    const ids = photos.map((photo) => photo.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    void send("owner.images.order", `/api/owner/products/${product.id}/images/order`, "PUT", { imageIds: ids }, done);
  }

  return (
    <div className="owner-step">
      <ApiFeedback error={error} focus />
      {photos.length > 1 && <p className="field-help">Drag photos to reorder, or use the arrows. The first photo is the cover customers see first.</p>}
      {photos.length === 0 && <div className="owner-photo-empty"><ImagePlaceholder /></div>}
      {photos.length > 0 && <ol className="owner-photo-grid" aria-busy={busy}>
        {photos.map((photo, index) => {
          const src = previews[photo.id] ?? (published ? photo.url : null);
          const name = `photo ${index + 1}`;
          return (
            <li key={photo.id} draggable={!busy} data-dragging={dragging === index || undefined} data-over={over === index && dragging !== index || undefined}
              onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(index)); setDragging(index); }}
              onDragOver={(event) => { if (dragging === null) return; event.preventDefault(); event.dataTransfer.dropEffect = "move"; setOver(index); }}
              onDragLeave={() => setOver((current) => current === index ? null : current)}
              onDrop={(event) => { event.preventDefault(); const from = dragging; setDragging(null); setOver(null);
                if (from !== null) move(from, index, index === 0 ? "New cover photo set." : `Moved a photo to position ${index + 1}.`); }}
              onDragEnd={() => { setDragging(null); setOver(null); }}>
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
      <OwnerPhotoUpload product={product} onUploaded={(next, added) => { setPreviews((current) => ({ ...current, ...added })); onSaved(next); }} />
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
    </div>
  );
}
