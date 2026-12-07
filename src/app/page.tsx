import { Suspense } from "react";
import { AnatomyBuilder } from "@/components/anatomy-builder";
import { AnatomySprite, StaticBike } from "@/components/anatomy-sprite";
import { BikeSelectionProvider, ShopPartsForm } from "@/components/bike-selection";
import { LoadingRows } from "@/components/storefront-state";
import { loadBuilderCatalog } from "@/lib/home-builder";
import type { BuilderCatalog } from "@/lib/anatomy";
import styles from "./rider-home.module.css";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ bike?: string | string[] }> };

export default async function Home({ searchParams }: Props) {
  const requested = (await searchParams).bike;
  const initialBike = typeof requested === "string" && /^[\w-]{1,80}$/.test(requested) ? requested : null;
  // Not awaited: the hero, picker and bike render first; catalogue-backed parts stream in.
  const catalog: Promise<BuilderCatalog> = loadBuilderCatalog().catch(() => ({ status: "unavailable" }));

  return (
    <main id="main-content" className={styles.home} tabIndex={-1}>
      <AnatomySprite />
      <BikeSelectionProvider initialBike={initialBike}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Carbon fibre · Classic motorcycles</p>
            <h1 id="hero-title">Build your café racer</h1>
            <p className={styles.description}>Hand-laid carbon parts, listed with the bikes they fit.</p>
            <ShopPartsForm catalog={catalog} className={styles.shopForm} pickerClassName={styles.picker} />
          </div>
          <div className={styles.heroBike}>
            <StaticBike title="Line drawing of an assembled café racer" />
          </div>
        </section>
        <section className={styles.anatomy} aria-labelledby="anatomy-title">
          <header className={styles.anatomyHeader}>
            <p className={styles.kicker}>Part by part</p>
            <h2 id="anatomy-title">Where each part fits</h2>
          </header>
          <Suspense fallback={<LoadingRows label="Loading featured parts" count={3} />}>
            <AnatomyBuilder catalog={catalog} />
          </Suspense>
        </section>
      </BikeSelectionProvider>
    </main>
  );
}
