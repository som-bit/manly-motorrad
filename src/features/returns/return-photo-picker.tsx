import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { maxReturnPhotos } from "@/lib/api/returns";

/** Photo picker for a return: 1 to 5 images with a preview and a remove button each. */
export function ReturnPhotoPicker({ photos, onChange, error, disabled }: {
  photos: File[]; onChange: (photos: File[]) => void; error?: string; disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => photos.map((photo) => URL.createObjectURL(photo)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  const full = photos.length >= maxReturnPhotos;

  return <div className="enquiry-photo-picker">
    <label htmlFor="photos">Photos of the part and the damage or issue</label>
    <input ref={input} id="photos" name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={disabled || full}
      aria-describedby="photos-help" aria-invalid={error ? true : undefined}
      onChange={(event) => {
        // Keep earlier choices so photos can be added one at a time; validation reports any extras.
        onChange([...photos, ...Array.from(event.currentTarget.files ?? [])]);
        event.currentTarget.value = "";
      }} />
    <span className="field-help" id="photos-help">
      Required. 1 to {maxReturnPhotos} JPEG, PNG or WebP photos, 5 MB each.
      {` ${photos.length} of ${maxReturnPhotos} chosen.`}
    </span>
    {error && <span className="field-error">{error}</span>}
    {photos.length > 0 && <ul className="enquiry-photo-grid" aria-label="Chosen photos">
      {photos.map((photo, index) => <li key={previews[index]}>
        <figure className="upload-preview">
          <Image src={previews[index]} alt={`Chosen photo ${index + 1}`} width={320} height={240} unoptimized />
          <figcaption>{photo.name}</figcaption>
        </figure>
        <button type="button" className="auth-secondary" disabled={disabled}
          onClick={() => { onChange(photos.filter((_, position) => position !== index)); input.current?.focus(); }}>
          Remove<span className="sr-only"> photo {index + 1}</span>
        </button>
      </li>)}
    </ul>}
  </div>;
}
