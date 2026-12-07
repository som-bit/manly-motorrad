import Image from "next/image";
import Link from "next/link";
import { CatalogFilterForm } from "@/components/catalog-filters";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { ProductCard } from "@/components/product-card";
import { CatalogNotice } from "@/components/site-chrome";
import { StatePanel } from "@/components/storefront-state";
import { WishlistControls } from "@/components/wishlist-control";
import { NativeSelect } from "@/components/ui/native-select";
import { getCatalog } from "@/lib/catalog-client";
import styles from "./rider-home.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const result = await getCatalog();
  const catalog = result.status === "ok" ? result.data : undefined;
  const products = catalog?.products.filter((product) => !product.isSample && !product.reference) ?? [];
  const previewModels = new Set(products.flatMap((product) => product.models));
  const previewCategories = new Set(products.map((product) => product.category));
  const models = catalog?.filters.models.filter(({ count, value }) => count > 0 && (catalog?.mode === "api" || previewModels.has(value))) ?? [];
  const categories = catalog?.filters.categories.filter(({ count, value }) => count > 0 && (catalog?.mode === "api" || previewCategories.has(value))) ?? [];
  const cards = (
    <div className={`product-grid ${styles.editorialGrid}`} data-reveal="stagger">
      {products.slice(0, 3).map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} next="/" prioritizePhoto={false} editorial />
      ))}
    </div>
  );

  return (
    <main id="main-content" className={styles.home} tabIndex={-1}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>Carbon fibre · Classic motorcycles</p>
          <h1 id="hero-title">Carbon,<br /><em>cut</em> for the classics.</h1>
          <p className={styles.description}>Carbon-fibre parts matched to your motorcycle.</p>
          <div className={styles.heroActions}>
            <Link href="/catalog" className="primary-link">Browse parts</Link>
            <Link href="/catalog" className={`brass-link ${styles.heroLink}`}>Check fitment</Link>
          </div>
          <p className={styles.hint}><span aria-hidden="true" />Move over the carbon · touch it on mobile</p>
        </div>
        <div className={styles.heroMedia}>
          <Image src="/images/cafe-racer-hero.webp" alt="" fill sizes="(max-width: 1080px) 100vw, 1040px" preload className={styles.heroImage} />
          <span className={styles.imageNote}>Illustrative motorcycle</span>
        </div>
      </section>
      <section className={`glass ${styles.fitment}`} aria-labelledby="fitment-title">
        <h2 id="fitment-title" className={styles.kicker}>{models.length ? "Shop by motorcycle" : "Find parts"}</h2>
        {models.length || categories.length ? <CatalogFilterForm className={styles.fitmentForm}>
          {models.length > 0 && <label>Motorcycle
            <NativeSelect name="model" defaultValue=""><option value="">All motorcycles</option>
              {models.map(({ value, name }) => <option value={value} key={value}>{name}</option>)}
            </NativeSelect>
          </label>}
          {categories.length > 0 && <label>Part
            <NativeSelect name="category" defaultValue=""><option value="">All carbon parts</option>
              {categories.map(({ value, name }) => <option value={value} key={value}>{name}</option>)}
            </NativeSelect>
          </label>}
          <button className="primary-link" type="submit">Find parts</button>
        </CatalogFilterForm> : <Link href="/catalog" className="brass-link">Browse the catalog</Link>}
      </section>
      <section className={styles.parts} aria-labelledby="home-parts-title">
        <header className={styles.partsHeader} data-reveal>
          <div><p className={styles.kicker}>Collection</p><h2 id="home-parts-title">Browse parts</h2></div>
          {products.length > 0 && <Link href="/catalog" className={`brass-link ${styles.heroLink}`}>View catalog <span aria-hidden="true">→</span></Link>}
        </header>
        {products.length > 0 && (catalog?.mode === "api" ? <WishlistControls next="/">{cards}</WishlistControls> : cards)}
        {products.length > 0 && catalog && <CatalogNotice preview={catalog.mode === "preview"} />}
        {catalog && !products.length && <StatePanel headingLevel={3} title="No parts listed yet" description="Check back for new listings." />}
        {!catalog && <CatalogUnavailable requestId={result.status === "unavailable" ? result.requestId : undefined} headingLevel={3} />}
      </section>
    </main>
  );
}
