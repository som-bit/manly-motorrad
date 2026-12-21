import type { Metadata } from "next";
import Link from "next/link";
import { AssemblyHero } from "@/features/home/assembly-hero";
import { CatalogUnavailable } from "@/features/catalog/catalog-unavailable";
import { ClipReveal } from "@/features/home/clip-reveal";
import { HomeBuilds } from "@/features/home/home-builds";
import { HomeFitment } from "@/features/home/home-fitment";
import { HomeMadeToOrder } from "@/features/home/home-made-to-order";
import { HomeMaterial } from "@/features/home/home-material";
import { HomeParts } from "@/features/home/home-parts";
import { StatePanel } from "@/components/storefront-state";
import { getCatalog, getHomeProducts, getRecentProducts } from "@/lib/api/catalog";
import { readSiteContent } from "@/lib/api/site-content-server";
import { siteContent } from "@/data/site-content";
import { recentBuilds, supportedModels } from "@/lib/home-content";
import styles from "@/features/home/rider-home.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [result, home, recent, owned] = await Promise.all([getCatalog(), getHomeProducts(), getRecentProducts(), readSiteContent()]);
  const catalog = result.status === "ok" ? result.data : undefined;
  const models = catalog ? supportedModels(catalog.filters.models) : [];
  const { hero } = siteContent;

  return (
    <main id="main-content" className={styles.home} tabIndex={-1}>
      <AssemblyHero>
        <p className={styles.kicker} data-carbon-text>{hero.kicker}</p>
        <h1 id="hero-title" data-carbon-text>{owned?.hero.title ?? <>{hero.headline.lead}<br /><em>{hero.headline.accent}</em> {hero.headline.rest}</>}</h1>
        <p className={styles.description} data-carbon-text>{owned?.hero.subtitle ?? hero.intro}</p>
        <div className={styles.heroActions}>
          <Link href="/catalog" className="primary-link">See all parts</Link>
          <Link href="#fitment-title" className={`brass-link ${styles.heroLink}`}>Check fitment</Link>
        </div>
      </AssemblyHero>
      <HomeMaterial content={siteContent.material} />
      <section className={styles.section} aria-labelledby="parts-title">
        <h2 id="parts-title" className={styles.sectionTitle} data-carbon-text>{siteContent.parts.title}</h2>
        {home.status === "ok" && home.data.length > 0 && <HomeParts title={siteContent.parts.title} products={home.data} />}
        {home.status === "ok" && home.data.length === 0 && <StatePanel headingLevel={3} title="New parts are on the bench." description="Nothing is listed right now. Tell us your bike and the part you want, and we’ll quote for it." actions={<Link href="/enquiries/new" className="brass-link">Ask for a part</Link>} />}
        {home.status !== "ok" && <CatalogUnavailable requestId={home.requestId} headingLevel={3} />}
      </section>
      <section className={styles.section} aria-labelledby="fitment-title">
        <h2 id="fitment-title" className={styles.sectionTitle} data-carbon-text>{siteContent.fitment.title}</h2>
        {models.length > 0 && <HomeFitment models={models} />}
        {catalog && !models.length && <StatePanel headingLevel={3} title="No bikes listed yet." description="The workshop is between batches. Tell us your bike and we’ll say whether we can make for it." actions={<Link href="/enquiries/new" className="brass-link">Ask about your bike</Link>} />}
        {!catalog && <CatalogUnavailable requestId={result.status === "unavailable" ? result.requestId : undefined} headingLevel={3} />}
      </section>
      <HomeMadeToOrder content={siteContent.madeToOrder} />
      <HomeBuilds title={siteContent.builds.title} builds={recentBuilds(recent.status === "ok" ? recent.data : [])} />
      <ClipReveal />
    </main>
  );
}
