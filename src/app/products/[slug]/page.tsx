import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/product-gallery";
import { ProductActions } from "@/components/product-actions";
import { ProductReviews } from "@/components/product-reviews";
import { catalogSearch, productPhotos, productPrice, productAvailability, readCatalogQuery, type PageQuery } from "@/lib/catalog";
import { getProduct } from "@/lib/catalog-client";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { InstagramSource } from "@/components/instagram-source";
import { MobileBuyBar } from "@/components/mobile-buy-bar";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<PageQuery> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getProduct((await params).slug);
  return { title: result.status === "ok" ? `${result.data.name} | Manly Motorrad` : result.status === "not-found" ? "Part not found | Manly Motorrad" : "Part temporarily unavailable | Manly Motorrad" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const result = await getProduct((await params).slug);
  if (result.status === "not-found") notFound();
  const search = catalogSearch(readCatalogQuery(await searchParams));
  const backHref = "/catalog" + search;
  if (result.status !== "ok") return (
    <main id="main-content" className="product-detail-page" tabIndex={-1}>
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href={backHref}>← Back to catalog</Link></nav>
      <CatalogUnavailable page="product" requestId={result.requestId} headingLevel={1} />
    </main>
  );
  const product = result.data;
  const { isSample } = product;
  const productHref = "/products/" + product.slug + search;
  const canAddToCart = product.mode === "api" && product.availability === "in_stock" && product.price?.currency === "INR";
  const fitment = product.fitment;
  const incompleteFitment = fitment && (fitment.status !== "known" || fitment.entries.some((entry) => !entry.years?.length || !entry.variant));
  const confirmedFitment = product.mode === "api" && fitment?.status === "known" && fitment.entries.length > 0 && !incompleteFitment;
  const fitmentDetails = (
    <section className="detail-fitment" aria-labelledby="fitment-heading">
      <h2 id="fitment-heading">{confirmedFitment ? "Confirmed fitment"
        : isSample ? "Sample motorcycle fitment · unverified" : "Motorcycle fitment"}</h2>
      {fitment?.entries.length ? (
        <ul>{fitment.entries.map((entry, index) => (
          <li key={`${entry.model}-${index}`}>{entry.modelName} · {entry.years?.length ? entry.years.join(", ") : "Confirm model year"} · {entry.variant || "Confirm variant"}</li>
        ))}</ul>
      ) : product.models.length > 0 ? (
        <ul>{product.models.map((model) => <li key={model}>{model}</li>)}</ul>
      ) : <p className="detail-note">No motorcycle fitment has been listed for this part.</p>}
      {fitment?.notes && <p className="detail-note">{fitment.notes}</p>}
      {!isSample && !confirmedFitment && <p className="detail-note">
        Confirm your motorcycle’s model year and variant with Manly Motorrad before ordering.
        {incompleteFitment && product.models.length > 0 && " Some fitment details are missing."}
      </p>}
    </section>
  );
  const showSummary = product.mode === "api" || isSample || Boolean(product.description);
  return (
    <main id="main-content" className="product-detail-page" tabIndex={-1}>
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href={backHref}>← Back to catalog</Link><span aria-hidden="true">/</span><span>{product.category}</span></nav>
      <div className="product-detail-grid">
        <header className="product-detail-heading">
          <p className="eyebrow"><span className="accent-line" />{product.category}</p>
          {isSample && <p className="detail-category">Sample listing</p>}
          <h1 id="product-title">{product.name}</h1>
        </header>
        <div className="product-detail-media">
          {product.photos.length ? (
            <ProductGallery key={product.slug} photos={productPhotos(product)} />
          ) : (
            <div className="detail-photo-stage corner-frame"><span className="card-photo-placeholder">Photo unavailable</span></div>
          )}
        </div>
        {showSummary && <div className={product.mode === "api" ? "product-detail-copy product-buy-panel" : "product-detail-copy"}>
          {product.mode === "api" ? (
            <>
              <section className="detail-commerce" aria-label="Price and availability">
                <p className="storefront-price">{productPrice(product)}</p>
                <p className="pill availability-pill" data-availability={product.availability ?? "unknown"}>{productAvailability(product)}</p>
                {product.availability === "made_to_order" && product.leadTime && (
                  <>
                    <p>Manufacturing lead time: {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>
                    {product.leadTime.note && <p>{product.leadTime.note}</p>}
                  </>
                )}
              </section>
              {canAddToCart && <MobileBuyBar price={productPrice(product)} />}
              <ProductActions key={product.slug} slug={product.slug} name={product.name} next={productHref} canAddToCart={canAddToCart} />
              {fitmentDetails}
            </>
          ) : isSample ? <p className="detail-note">Illustrative listing · unavailable to order.</p> : null}
          {product.description && <p className="detail-note">{product.description}</p>}
        </div>}
      </div>
      <div className="product-support" data-reveal>
        {(product.mode !== "api" || product.installationNotes) && <div className="product-specifications">
          {product.mode !== "api" && fitmentDetails}
          {product.installationNotes && <section className="detail-fitment"><h2>Installation notes</h2><p className="detail-note">{product.installationNotes}</p></section>}
        </div>}
        {product.reference && (
          <section className="customer-surface" aria-labelledby="showcase-source">
            <h2 id="showcase-source">From the workshop</h2>
            <p>This part is featured by Manly Motorrad. Contact the workshop to confirm motorcycle fitment, price and availability.</p>
            <a className="auth-text-link" href={product.reference} target="_blank" rel="noopener noreferrer">
              View the @manlymotorrad Instagram highlight <span aria-hidden="true">↗</span>
            </a>
          </section>
        )}
        {product.instagramUrl && <InstagramSource key={product.instagramUrl} url={product.instagramUrl}
          credit={product.instagramCredit} embedEnabled={product.instagramEmbedEnabled} />}
        {product.mode === "api" && <ProductReviews key={product.slug} slug={product.slug} next={productHref} />}
      </div>
    </main>
  );
}
