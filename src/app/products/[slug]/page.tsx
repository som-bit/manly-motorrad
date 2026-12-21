import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/features/product/product-gallery";
import { ProductActions } from "@/features/product/product-actions";
import { ProductReviews } from "@/features/product/product-reviews";
import { catalogSearch, productPhotos, productPrice, productAvailability, readCatalogQuery, type PageQuery } from "@/lib/catalog";
import { getProduct } from "@/lib/api/catalog";
import { CatalogUnavailable } from "@/features/catalog/catalog-unavailable";
import { MobileBuyBar } from "@/features/product/mobile-buy-bar";
import { ImagePlaceholder } from "@/components/content-placeholder";
import { ProductSpecs } from "@/features/product/product-specs";
import { TextPlaceholder } from "@/components/text-placeholder";
import { JsonLd } from "@/components/json-ld";
import { noIndex, siteName, siteOrigin } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<PageQuery> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (result.status !== "ok") return { title: result.status === "not-found" ? "Part not found" : "Part temporarily unavailable", robots: noIndex };
  const { name, description, photos } = result.data;
  const summary = description?.trim().slice(0, 200) || `${name}: carbon fibre part for classic motorcycles. Check fitment before you order.`;
  const image = photos[0]?.src;
  return {
    title: name, description: summary, alternates: { canonical: `/products/${slug}` },
    openGraph: { type: "website", title: name, description: summary, url: `/products/${slug}`, ...(image ? { images: [{ url: image, alt: photos[0]?.alt ?? name }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title: name, description: summary, ...(image ? { images: [image] } : {}) },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const result = await getProduct((await params).slug);
  if (result.status === "not-found") notFound();
  const search = catalogSearch(readCatalogQuery(await searchParams));
  const backHref = "/catalog" + search;
  if (result.status !== "ok") return (
    <main id="main-content" className="product-detail-page" tabIndex={-1}>
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href={backHref}>← All parts</Link></nav>
      <CatalogUnavailable page="product" requestId={result.requestId} headingLevel={1} />
    </main>
  );
  const product = result.data;
  const productHref = "/products/" + product.slug + search;
  const canAddToCart = product.availability === "in_stock" && product.price?.currency === "INR";
  const fitment = product.fitment;
  const incompleteFitment = fitment && (fitment.status !== "known" || fitment.entries.some((entry) => !entry.years?.length || !entry.variant));
  const confirmedFitment = fitment?.status === "known" && fitment.entries.length > 0 && !incompleteFitment;
  const fitmentDetails = (
    <section className="detail-fitment" aria-labelledby="fitment-heading">
      <h2 id="fitment-heading">{confirmedFitment ? "Fits" : "Fitment"}</h2>
      {fitment?.entries.length ? (
        <ul>{fitment.entries.map((entry, index) => (
          <li key={`${entry.model}-${index}`}>{entry.modelName} · {entry.years?.length ? entry.years.join(", ") : "Year to confirm"} · {entry.variant || "Variant to confirm"}</li>
        ))}</ul>
      ) : product.models.length > 0 ? (
        <ul>{product.models.map((model) => <li key={model}>{model}</li>)}</ul>
      ) : <p className="detail-note">No fitment listed yet. Ask us before you order.</p>}
      {fitment?.notes && <p className="detail-note">{fitment.notes}</p>}
      {!confirmedFitment && <p className="detail-note">
        Tell us your bike’s year and variant before you order.
        {incompleteFitment && product.models.length > 0 && " Some details are still to confirm."}
      </p>}
    </section>
  );
  const availabilityUrl: Record<string, string> = {
    in_stock: "https://schema.org/InStock", made_to_order: "https://schema.org/PreOrder", out_of_stock: "https://schema.org/OutOfStock",
  };
  const absolute = (url: string) => (url.startsWith("/") ? siteOrigin + url : url);
  const structuredData = {
    "@context": "https://schema.org", "@type": "Product", name: product.name, sku: product.slug,
    url: `${siteOrigin}/products/${product.slug}`, category: product.category,
    brand: { "@type": "Brand", name: siteName },
    ...(product.description ? { description: product.description } : {}),
    ...(product.photos.length ? { image: product.photos.map((photo) => absolute(photo.src)) } : {}),
    ...(product.price ? { offers: {
      "@type": "Offer", url: `${siteOrigin}/products/${product.slug}`, priceCurrency: product.price.currency,
      price: product.price.amount.toFixed(2),
      ...(product.availability && availabilityUrl[product.availability] ? { availability: availabilityUrl[product.availability] } : {}),
    } } : {}),
  };
  return (
    <main id="main-content" className="product-detail-page" tabIndex={-1}>
      <JsonLd data={structuredData} />
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href={backHref}>← All parts</Link><span aria-hidden="true">/</span><span>{product.category}</span></nav>
      <div className="product-detail-grid">
        <header className="product-detail-heading">
          <p className="eyebrow">{product.category}</p>
          <h1 id="product-title">{product.name}</h1>
        </header>
        <div className="product-detail-media">
          {product.photos.length ? (
            <ProductGallery key={product.slug} photos={productPhotos(product)} />
          ) : (
            <div className="detail-photo-stage"><ImagePlaceholder /></div>
          )}
        </div>
        <div className="product-detail-copy product-buy-panel">
          <section className="detail-commerce" aria-label="Price and availability">
            <p className="storefront-price">{productPrice(product)}</p>
            <p className="pill availability-pill" data-availability={product.availability ?? "unknown"}>{productAvailability(product)}</p>
            {product.availability === "made_to_order" && product.leadTime && (
              <>
                <p className="label">Made to order · {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>
                {product.leadTime.note && <p>{product.leadTime.note}</p>}
              </>
            )}
          </section>
          {canAddToCart && <MobileBuyBar price={productPrice(product)} />}
          <ProductActions key={product.slug} slug={product.slug} name={product.name} next={productHref} canAddToCart={canAddToCart} />
          {fitmentDetails}
          {product.description ? <p className="detail-note">{product.description}</p> : <TextPlaceholder label="Product details coming soon" lines={4} />}
        </div>
      </div>
      <div className="product-support" data-reveal suppressHydrationWarning>
        <div className="product-specifications">
          <ProductSpecs specs={product.specs} />
          {product.installationNotes && <section className="detail-fitment"><h2>Fitting notes</h2><p className="detail-note">{product.installationNotes}</p></section>}
        </div>
        <ProductReviews key={product.slug} slug={product.slug} next={productHref} />
      </div>
    </main>
  );
}
