"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { maxProductPhotos, photoProblem, uploadOwnerPhoto, type OwnerProduct } from "@/lib/api/owner-products";

type Pending = { key: string; file: File; alt: string; preview: string; problem: string | null; status: "ready" | "uploading" | "failed"; progress: number };

/**
 * Pick several photos, describe each, then upload them one after another. Each successful upload
 * hands back the updated product and the local preview, so drafts show their photos before the
 * public image endpoint serves them.
 */
export function OwnerPhotoUpload({ product, onUploaded }: {
  product: OwnerProduct;
  onUploaded: (product: OwnerProduct, previews: Record<string, string>) => void;
}) {
  const [queue, setQueue] = useState<Pending[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const room = maxProductPhotos - product.photos.length;
  const ready = queue.filter((item) => !item.problem);
  // Previews still queued belong here; uploaded ones are handed to the photo grid, which revokes them.
  const owned = useRef<Pending[]>([]);
  useEffect(() => { owned.current = queue; }, [queue]);
  useEffect(() => () => owned.current.forEach((item) => URL.revokeObjectURL(item.preview)), []);

  function choose(files: FileList | null) {
    queue.forEach((item) => URL.revokeObjectURL(item.preview));
    const picked = Array.from(files ?? []).map((file, index) => ({
      key: `${file.name}-${file.lastModified}-${index}`, file, alt: product.name, preview: URL.createObjectURL(file),
      problem: photoProblem(file), status: "ready" as const, progress: 0,
    }));
    setQueue(picked);
    setStatus(picked.length > room ? `Only ${room} more ${room === 1 ? "photo fits" : "photos fit"}; the rest won’t upload.` : "");
  }

  async function upload() {
    if (busy) return;
    setBusy(true);
    let current = product;
    let done = 0;
    const kept: Pending[] = [];
    for (const item of ready.slice(0, room)) {
      setQueue((items) => items.map((entry) => entry.key === item.key ? { ...entry, status: "uploading" } : entry));
      setStatus(`Uploading ${item.file.name}…`);
      try {
        const known = new Set(current.photos.map((photo) => photo.id));
        current = await uploadOwnerPhoto(product.id, item.file, item.alt.trim() || product.name, (progress) =>
          setQueue((items) => items.map((entry) => entry.key === item.key ? { ...entry, progress } : entry)));
        const added = current.photos.find((photo) => !known.has(photo.id));
        onUploaded(current, added ? { [added.id]: item.preview } : {});
        done += 1;
      } catch (error) {
        kept.push({ ...item, status: "failed", progress: 0, problem: error instanceof AuthError ? error.message : "Upload failed." });
      }
    }
    setQueue(kept);
    setStatus(`${done} ${done === 1 ? "photo" : "photos"} uploaded.${kept.length ? ` ${kept.length} failed; see below.` : ""}`);
    if (input.current) input.current.value = "";
    setBusy(false);
  }

  return (
    <div className="owner-photo-upload">
      <label htmlFor="photos">Add photos <span className="field-optional">{room} of {maxProductPhotos} left</span>
        <input ref={input} id="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy || room <= 0}
          onChange={(event) => choose(event.currentTarget.files)} />
      </label>
      <span className="field-help">JPEG, PNG or WebP, up to 4 MiB each. The first photo is the cover; reorder them below.</span>
      {queue.length > 0 && <ul className="owner-upload-queue">
        {queue.map((item) => (
          <li key={item.key} data-status={item.status}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, never optimised */}
            <img src={item.preview} alt="" width={72} height={72} />
            <label>Describe photo: {item.file.name}
              <input value={item.alt} maxLength={150} disabled={busy} onChange={(event) => {
                const alt = event.currentTarget.value;
                setQueue((items) => items.map((entry) => entry.key === item.key ? { ...entry, alt } : entry));
              }} />
            </label>
            {item.status === "uploading" && <progress max={1} value={item.progress} aria-label={`Uploading ${item.file.name}`}>{Math.round(item.progress * 100)}%</progress>}
            {item.problem && <p className="field-error">{item.problem}</p>}
          </li>
        ))}
      </ul>}
      {ready.length > 0 && room > 0 && <Button type="button" onClick={() => { void upload(); }} disabled={busy}>
        {busy ? "Uploading…" : `Upload ${Math.min(ready.length, room)} ${Math.min(ready.length, room) === 1 ? "photo" : "photos"}`}
      </Button>}
      <p className="field-help" role="status" aria-live="polite">{status}</p>
    </div>
  );
}
