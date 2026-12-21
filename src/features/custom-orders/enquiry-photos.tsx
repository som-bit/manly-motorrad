import Image from "next/image";
import type { EnquiryPhoto } from "@/lib/api/enquiries";

// Customer reference photos, served through the private same-origin photo proxy.
export function EnquiryPhotos({ photos, label = "Your reference photos" }: { photos: EnquiryPhoto[]; label?: string }) {
  if (!photos.length) return <p className="field-help">No reference photos were attached.</p>;
  return <ul className="enquiry-photo-grid" aria-label={label}>
    {photos.map((photo, index) => <li key={photo.id}>
      <figure className="upload-preview">
        <a href={photo.src} target="_blank" rel="noopener">
          <Image src={photo.src} alt={`Reference photo ${index + 1}`} width={320} height={240} unoptimized />
          <span className="sr-only"> (opens full size in a new tab)</span>
        </a>
      </figure>
    </li>)}
  </ul>;
}
