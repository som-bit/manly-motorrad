"use client";

import { useState } from "react";
import { OwnerProductCommerce } from "@/components/owner-product-commerce";
import { OwnerProductDetails } from "@/components/owner-product-details";
import { OwnerProductPhotos } from "@/components/owner-product-photos";
import { refreshStorefront, type OwnerProduct } from "@/lib/owner-products";

/** Owner product editor: photos, details and sale settings share one current copy of the product. */
export function OwnerProductEditor({ initial }: { initial: OwnerProduct }) {
  const [product, setProductState] = useState(initial);
  // Every saved change reaches here; refresh the storefront cache so it shows on the next visit.
  const setProduct = (next: OwnerProduct) => { setProductState(next); void refreshStorefront(); };
  return (
    <div className="owner-editor">
      <OwnerProductPhotos product={product} onChange={setProduct} />
      <OwnerProductDetails product={product} onChange={setProduct} />
      <OwnerProductCommerce product={product} onChange={setProduct} />
    </div>
  );
}
