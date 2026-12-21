"use client";

import Link from "next/link";
import { ProductPhoto } from "@/features/product/product-photo";
import { productPhotoUrlPattern } from "@/lib/catalog";
import { formatPaise, type ProductSummary } from "@/lib/api/customer";

function safeImageUrl(value: string | null) {
  if (!value) return null;
  if (productPhotoUrlPattern.test(value)) return value;
  try {
    const url = new URL(value);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) return url.href;
  } catch {
    return null;
  }
  return null;
}

export function SavedProduct({ product, showAvailability = true }: { product: ProductSummary; showAvailability?: boolean }) {
  const image = safeImageUrl(product.imageUrl);
  const price = product.pricePaise !== null && product.currency === "INR" ? formatPaise(product.pricePaise) : null;
  return <div className="saved-product">
    <div className="saved-product-media">
      {image ? <ProductPhoto photo={{ src: image, alt: product.name ?? "Saved part", credit: { name: "" } }} className="saved-product-photo" width={100} height={82} sizes="100px" />
        : <span className="saved-product-placeholder">No photo</span>}
    </div>
    <div>
      <h3>{product.name ? <Link className="saved-product-link" href={"/products/" + product.slug}>{product.name}</Link>
        : "Part unavailable"}</h3>
      {!product.name && <p className="field-help">{product.slug}</p>}
      <p className="saved-product-meta">
        <span>{price ? <>{!showAvailability && "Unit price "}{price}</> : "Price unavailable"}</span>
        {showAvailability && <span>{availabilityLabel(product.availability)}</span>}
      </p>
    </div>
  </div>;
}

function availabilityLabel(availability: string | null) {
  switch (availability) {
    case "in_stock": return "In stock";
    case "out_of_stock": return "Out of stock";
    case "made_to_order": return "Made to order";
    case "coming_soon": return "Coming soon";
    default: return "Availability unknown";
  }
}
