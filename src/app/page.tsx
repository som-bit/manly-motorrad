import Link from "next/link";
import { CatalogFilterForm } from "@/components/catalog-filters";
import { AssemblyHero } from "@/components/assembly-hero";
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
      <AssemblyHero>
        <p className={styles.kicker}>Carbon fibre parts · Made in India</p>
        <h1 id="hero-title">Carbon,<br /><em>cut</em> for the classics.</h1>
        <p className={styles.description}>Made in [WORKSHOP CITY] for the Interceptor 650, Continental GT 650 and CB350. Each part is cut for one bike, not most bikes.</p>
        <div className={styles.heroActions}>
          <Link href="/catalog" className="primary-link">See all parts</Link>
          <Link href="#fitment-title" className={`brass-link ${styles.heroLink}`}>Check fitment</Link>
        </div>
      </AssemblyHero>
      <section className={styles.parts} aria-labelledby="home-parts-title">
        <header className={styles.partsHeader} data-reveal data-carbon-shade>
          <div><p className={styles.kicker}>Custom finishes · Twill or forged · Gloss or matte</p><h2 id="home-parts-title">Off the bench</h2></div>
          {products.length > 0 && <Link href="/catalog" className={`brass-link ${styles.heroLink}`}>See all parts <span aria-hidden="true">→</span></Link>}
        </header>
        <div className={`glass ${styles.fitment}`} role="search" aria-labelledby="fitment-title">
          <h2 id="fitment-title" className="sr-only">{models.length ? "Shop by motorcycle" : "Find parts"}</h2>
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
            <button className="primary-link" type="submit">Check fitment</button>
          </CatalogFilterForm> : <Link href="/catalog" className="brass-link">See all parts</Link>}
        </div>
        {products.length > 0 && (catalog?.mode === "api" ? <WishlistControls next="/">{cards}</WishlistControls> : cards)}
        {products.length > 0 && catalog && <CatalogNotice preview={catalog.mode === "preview"} />}
        {catalog && !products.length && <StatePanel headingLevel={3} title="Nothing listed yet." description="The workshop is between batches. Check back soon, or ask us to make the part you need." />}
        {!catalog && <CatalogUnavailable requestId={result.status === "unavailable" ? result.requestId : undefined} headingLevel={3} />}
      </section>
    </main>
  );
}
