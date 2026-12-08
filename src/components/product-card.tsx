import Link from "next/link";
import { catalogSearch, productPrice, productAvailability, type CatalogProduct, type CatalogQuery } from "@/lib/catalog";
import { ProductPhoto } from "@/components/product-photo";
import { PhotoCredit } from "@/components/photo-credit";
import { WishlistToggle } from "@/components/wishlist-control";

export function ProductCard({ product, index, query = {}, next, prioritizePhoto = true, editorial = false }: {
  product: CatalogProduct;
  index: number;
  query?: CatalogQuery;
  next?: string;
  prioritizePhoto?: boolean;
  editorial?: boolean;
}) {
  const { isSample } = product;
  const photo = product.photos[0];
  const search = catalogSearch(query);
  const titleId = `${product.id}-title`;
  return (
    <article className="product-card editorial-card" data-layout={editorial ? "editorial" : "grid"} data-spotlight aria-labelledby={titleId}>
      <Link className="product-card-link" href={`/products/${product.slug}${search}`} aria-labelledby={titleId}>
        <div className="product-visual">
          {photo ? (
            <ProductPhoto photo={photo} width={780} height={665} priority={prioritizePhoto && index === 0} className="product-photo" />
          ) : (
            <span className="card-photo-placeholder">{product.reference ? "Workshop build · photo to follow" : isSample ? "Sample listing" : "Photo to follow"}</span>
          )}
        </div>
        <div className="product-info">
          <div className="editorial-card-title">
            <span className="num-label" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <h3 id={titleId}>{product.name}</h3>
          </div>
          <div className="editorial-card-row">
            {product.mode === "api" && <p className="storefront-price">{productPrice(product)}</p>}
            <span className="brass-link editorial-card-action" aria-hidden="true">See the part →</span>
          </div>
          <div className="editorial-card-details">
            <p className="product-category">{product.category}{isSample && " · Sample"}</p>
            {product.models.length > 0 && <p className="card-fitment label">Fits: {product.models.join(" / ")}{isSample && " · not checked"}</p>}
            {product.mode === "api" && <p className="card-availability" data-availability={product.availability ?? "unknown"}>{productAvailability(product)}</p>}
            {product.mode === "api" && product.availability === "made_to_order" && product.leadTime && <p className="card-lead-time label">Made to order · {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>}
          </div>
        </div>
      </Link>
      {photo && <PhotoCredit photo={photo} className="card-credit" />}
      {product.mode === "api" && <div className="card-wishlist">
        <WishlistToggle slug={product.slug} name={product.name} next={next ?? "/catalog" + search} />
      </div>}
    </article>
  );
}
