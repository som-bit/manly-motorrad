import Link from "next/link";
import { ImagePlaceholder } from "@/components/content-placeholder";
import type { OwnerProduct } from "@/lib/owner-products";

const stateLabels: Record<OwnerProduct["state"], string> = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived" };

/** Every product in any state, newest edit first, each linking to its editor. */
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
            <span className="owner-product-meta">{stateLabels[product.state]} · {product.photos.length} {product.photos.length === 1 ? "photo" : "photos"}</span>
            <span className="brass-link" aria-hidden="true">Edit →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
