import Link from "next/link";
import { getCatalog } from "@/lib/catalog-client";
import { ProductPhoto } from "@/components/product-photo";
import { PhotoCredit } from "@/components/photo-credit";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { CatalogNotice } from "@/components/site-chrome";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";

export default async function Home() {
  const result = await getCatalog();
  const catalog = result.status === "ok" ? result.data : undefined;
  const products = catalog?.products ?? [];
  const featuredProduct = products[0];
  const featuredPhoto = featuredProduct?.photos[0];
  return (
    <>
      <main id="main-content">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="accent-line" /> CARBON-FIBRE / MOTORCYCLE PARTS</p>
            <h1 id="hero-title">Every detail.<br /><span>More carbon.</span></h1>
            <p className="intro">Explore carbon-fibre bodywork, trim and protection for your motorcycle.</p>
            <Link className="primary-link" href="/catalog">Browse the catalog <span aria-hidden="true">↗</span></Link>
          </div>
          {catalog && <figure className="home-product-photo">
            {featuredPhoto ? (
              <ProductPhoto photo={featuredPhoto} width={780} height={665} priority />
            ) : (
              <div className="product-visual">
                {featuredProduct?.mode === "preview" && <div aria-hidden="true" className={`part-shape ${featuredProduct.illustration}`} />}
                <span className="placeholder-label">{featuredProduct ? "Photo unavailable" : "More parts coming soon"}</span>
              </div>
            )}
            <figcaption>{featuredProduct?.name ?? "From the Manly Motorrad workshop"}{featuredPhoto && <PhotoCredit photo={featuredPhoto} />}</figcaption>
          </figure>}
        </section>
        {catalog?.mode === "preview" ? <aside className="demo-notice"><strong>Catalog concept</strong><span>Product photos are credited to their creators. Cards marked Sample contain illustrative products, fitments and placeholder images. Confirm model year and variant compatibility with Manly Motorrad before ordering.</span></aside> : catalog && <CatalogNotice />}
        <section id="catalog" className="catalog" aria-labelledby="catalog-title">
          <div className="section-heading">
            <div><p className="eyebrow">FROM THE WORKSHOP</p><h2 id="catalog-title">Real parts. Real character.</h2></div>
            <Link className="collection-all-link" href="/catalog">{catalog ? `Explore all ${catalog.total} parts` : "Explore parts"} ↗</Link>
          </div>
          {!catalog ? <CatalogUnavailable /> : products.length ? <div className="product-grid">
            {products.slice(0, 3).map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
          </div> : <section className="empty-results" aria-labelledby="home-empty-title"><h3 id="home-empty-title">No parts to show yet.</h3><p>Check back for parts from the workshop.</p></section>}
        </section>
        <section className="fitment-note" aria-labelledby="fitment-title">
          <span className="note-symbol" aria-hidden="true">↗</span>
          <div><h2 id="fitment-title">The right part starts with the right fit.</h2><p>Before ordering, confirm your motorcycle’s model, year and part compatibility with Manly Motorrad.</p></div>
        </section>
      </main>
    </>
  );
}
