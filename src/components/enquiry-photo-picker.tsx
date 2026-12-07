import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { maxEnquiryPhotos } from "@/lib/storefront-validation";

export function EnquiryPhotoPicker({ photos, onChange, error, disabled }: {
  photos: File[]; onChange: (photos: File[]) => void; error?: string; disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => photos.map((photo) => URL.createObjectURL(photo)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  const full = photos.length >= maxEnquiryPhotos;

  return <div className="enquiry-photo-picker">
    <label htmlFor="photos">Reference photos <span className="field-optional">Optional</span></label>
    <input ref={input} id="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={disabled || full}
      aria-describedby="photos-help" aria-invalid={error ? true : undefined}
      onChange={(event) => {
        const chosen = Array.from(event.currentTarget.files ?? []);
        // Keep earlier choices so photos can be added one at a time; validation reports any extras.
        onChange([...photos, ...chosen]);
        event.currentTarget.value = "";
      }} />
    <span className="field-help" id="photos-help">
      Up to {maxEnquiryPhotos} JPEG, PNG or WebP photos, 4 MiB each. Show the bike, the mounting area and any part you want matched.
      {photos.length > 0 && ` ${photos.length} of ${maxEnquiryPhotos} chosen.`}
    </span>
    {error && <span className="field-error">{error}</span>}
    {photos.length > 0 && <ul className="enquiry-photo-grid" aria-label="Chosen photos">
      {photos.map((photo, index) => <li key={previews[index]}>
        <figure className="upload-preview corner-frame">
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
