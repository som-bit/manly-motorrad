import Link from "next/link";
import { catalogSearch, productPrice, productAvailability, type CatalogProduct, type CatalogQuery } from "@/lib/catalog";
import { ProductPhoto } from "@/components/product-photo";
import { PhotoCredit } from "@/components/photo-credit";

export function ProductCard({ product, index, query = {} }: { product: CatalogProduct; index: number; query?: CatalogQuery }) {
  const { isSample } = product;
  const photo = product.photos[0];
  return (
    <article className="product-card" aria-labelledby={`${product.id}-title`}>
      <Link className="product-card-link" href={`/products/${product.slug}${catalogSearch(query)}`}>
        <div className="product-visual">
          <span className="item-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          {photo ? (
            <ProductPhoto photo={photo} width={780} height={665} priority={index === 0} className="product-photo" />
          ) : (
            <>{product.mode === "preview" && <div aria-hidden="true" className={`part-shape ${product.illustration}`} />}<span className="placeholder-label">{isSample ? "Illustration · sample" : "Photo unavailable"}</span></>
          )}
        </div>
        <div className="product-info">
          <p className="product-category">{product.category}<span>{isSample ? "Sample" : "Manly Motorrad"}</span></p>
          <h3 id={`${product.id}-title`}>{product.name}<span className="card-arrow" aria-hidden="true">↗</span></h3>
          <p className="card-fitment">{product.models.join(" / ")}</p>
          <p className="sample-caption">{isSample ? "Sample fitment · unverified" : "Confirm model year & variant fitment"}</p>
          {product.mode === "api" && <><p className="card-fitment product-price">{productPrice(product)}</p><p className="sample-caption">{productAvailability(product)}</p>{product.availability === "made_to_order" && product.leadTime && <p className="sample-caption">Manufacturing lead time: {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>}</>}
          <span className="view-part">View part <span aria-hidden="true">→</span></span>
        </div>
      </Link>
      {photo && <PhotoCredit photo={photo} className="card-credit" />}
    </article>
  );
}
