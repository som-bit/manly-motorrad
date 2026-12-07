"use client";

import { useState } from "react";
import type { ProductPhoto } from "@/lib/catalog";
import { ProductPhoto as Photo } from "@/components/product-photo";
import { PhotoCredit } from "@/components/photo-credit";

export function ProductGallery({ photos }: { photos: ProductPhoto[] }) {
  const [selected, setSelected] = useState(0);
  const photo = photos[selected] ?? photos[0];
  if (!photo) return null;
  return (
    <div className="product-gallery">
      <div className="detail-photo-stage corner-frame"><Photo photo={photo} width={1000} height={900} className="detail-photo" priority /></div>
      {photos.length > 1 && (
        <div className="photo-thumbnails" role="group" aria-label="Product photos">
          {photos.map((item, index) => <button key={item.src} type="button" aria-label={`Show photo ${index + 1}: ${item.alt}`} aria-pressed={selected === index} onClick={() => setSelected(index)}><Photo photo={{ ...item, alt: "" }} width={90} height={90} /></button>)}
        </div>
      )}
      <PhotoCredit photo={photo} className="photo-source" />
    </div>
  );
}
