import Link from "next/link";
import { ImagePlaceholder } from "@/components/content-placeholder";
import { OwnerStockControl } from "@/features/owner/owner-stock-control";
import { statusLabel } from "@/lib/owner-product-form";
import type { OwnerProduct } from "@/lib/api/owner-products";

/** Every product in any state, newest edit first, each linking to its editor with its stock beside it. */
export function OwnerProductsList({ products }: { products: OwnerProduct[] }) {
  return (
    <ul className="owner-product-list">
      {products.map((product) => (
        <li key={product.id}>
          <Link href={`/admin/products/${product.id}`} className="owner-product-row">
            <span className="owner-product-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element -- same-origin proxy URL of a published photo */}
              {product.state === "published" && product.photos[0] ? <img src={product.photos[0].url} alt="" /> : <ImagePlaceholder />}
            </span>
            <span className="owner-product-name">{product.name || "Untitled draft"}</span>
            <span className="owner-product-meta"><span className="owner-status" data-state={statusLabel(product.state).toLowerCase()}>{statusLabel(product.state)}</span> {product.photos.length} {product.photos.length === 1 ? "photo" : "photos"}{product.featured && " · featured on home"}</span>
            <span className="brass-link" aria-hidden="true">Edit →</span>
          </Link>
          {product.state !== "archived" && <OwnerStockControl productId={product.id} name={product.name || "Untitled draft"}
            stock={product.stock} availability={product.availability} />}
        </li>
      ))}
    </ul>
  );
}
