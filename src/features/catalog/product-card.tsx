import Link from "next/link";
import { catalogSearch, productPrice, productAvailability, type CatalogProduct, type CatalogQuery } from "@/lib/catalog";
import { ProductPhoto } from "@/features/product/product-photo";
import { PhotoCredit } from "@/components/photo-credit";
import { WishlistToggle } from "@/features/cart/wishlist-control";
import { ImagePlaceholder } from "@/components/content-placeholder";

// The desktop grid shows three cards in its first row; any of them can be the page's LCP image.
const firstRowCards = 3;

export function ProductCard({ product, index, query = {}, next, prioritizePhoto = true, editorial = false }: {
  product: CatalogProduct;
  index: number;
  query?: CatalogQuery;
  next?: string;
  prioritizePhoto?: boolean;
  editorial?: boolean;
}) {
  const photo = product.photos[0];
  const search = catalogSearch(query);
  const titleId = `${product.id}-title`;
  return (
    <article className="product-card editorial-card" data-layout={editorial ? "editorial" : "grid"} data-spotlight aria-labelledby={titleId}>
      <Link className="product-card-link" href={`/products/${product.slug}${search}`} aria-labelledby={titleId}>
        <div className="product-visual">
          {photo ? (
            <ProductPhoto photo={photo} thumb sizes="(min-width: 1200px) 400px, (min-width: 640px) 33vw, 100vw" width={780} height={665} priority={prioritizePhoto && index < firstRowCards} className="product-photo" />
          ) : (
            <ImagePlaceholder />
          )}
        </div>
        <div className="product-info">
          <div className="editorial-card-title">
            <span className="num-label" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <h3 id={titleId}>{product.name}</h3>
          </div>
          <div className="editorial-card-row">
            <p className="storefront-price">{productPrice(product)}</p>
            <span className="brass-link editorial-card-action" aria-hidden="true">See the part →</span>
          </div>
          <div className="editorial-card-details">
            <p className="product-category">{product.category}</p>
            {product.models.length > 0 && <p className="card-fitment label">Fits: {product.models.join(" / ")}</p>}
            <p className="card-availability" data-availability={product.availability ?? "unknown"}>{productAvailability(product)}</p>
            {product.availability === "made_to_order" && product.leadTime && <p className="card-lead-time label">Made to order · {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>}
          </div>
        </div>
      </Link>
      {photo && <PhotoCredit photo={photo} className="card-credit" />}
      <div className="card-wishlist">
        <WishlistToggle slug={product.slug} name={product.name} next={next ?? "/catalog" + search} />
      </div>
    </article>
  );
}
