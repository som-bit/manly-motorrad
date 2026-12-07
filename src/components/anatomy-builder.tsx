"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { AnatomyCard, cardId } from "@/components/anatomy-card";
import { AnatomyDiagram, partStates } from "@/components/anatomy-diagram";
import { AnatomyHotspots } from "@/components/anatomy-hotspots";
import { BikePicker, catalogHref, useResolvedBike } from "@/components/bike-selection";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { featureProducts, hotspotById, type AnatomyProduct, type BikeOption, type BuilderCatalog, type HotspotId } from "@/lib/anatomy";
import styles from "@/app/rider-home.module.css";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const number = (index: number) => String(index + 1).padStart(2, "0");

export function AnatomyBuilder({ catalog }: { catalog: Promise<BuilderCatalog> }) {
  const data = use(catalog);
  const { current } = useResolvedBike(data);
  const featured = useMemo(() => (data.status === "ok" ? featureProducts(data.products, current?.value ?? null) : []), [data, current]);

  if (data.status === "unavailable") return <CatalogUnavailable requestId={data.requestId} headingLevel={3} />;
  if (!featured.length) {
    return current
      ? <StatePanel headingLevel={3} title={`No listed parts for the ${current.name} yet`}
          description="None of the parts we feature here list confirmed fitment for this bike. Choose another bike or browse the full catalogue."
          actions={<><BikePicker catalog={catalog} label="Change bike" className={styles.inlinePicker} /><Button asChild variant="outline"><Link href={catalogHref(current.value)}>Open the catalog</Link></Button></>} />
      : <StatePanel headingLevel={3} title="No parts to feature yet" description="New carbon parts are listed in the catalogue as they are made."
          actions={<Button asChild variant="outline"><Link href="/catalog">Open the catalog</Link></Button>} />;
  }
  // Keyed: a new bike (a new set of featured parts) starts again from the first part.
  return <AnatomyStage key={featured.map((product) => product.slug).join(",")} featured={featured} bike={current} />;
}

function AnatomyStage({ featured, bike: current }: { featured: AnatomyProduct[]; bike: BikeOption | null }) {
  const ids = useMemo(() => featured.map((product) => product.hotspot), [featured]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [final, setFinal] = useState(false);
  const [preview, setPreview] = useState<HotspotId | null>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const finalRef = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);

  // Reading-line observer. It only reads positions: no scrolling, no snapping, no spacer height.
  useEffect(() => {
    if (!ids.length) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const targets = items.current.slice(0, ids.length).filter((item): item is HTMLLIElement => item !== null);
    const visible = new Map<Element, IntersectionObserverEntry>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.set(entry.target, entry); else visible.delete(entry.target);
      }
      const line = wide ? window.innerHeight * 0.36 : 0;
      let best: { index: number; distance: number } | null = null;
      for (const entry of Array.from(visible.values())) {
        const index = targets.indexOf(entry.target as HTMLLIElement);
        if (index === -1) continue;
        const box = entry.boundingClientRect;
        const distance = wide ? Math.abs((box.top + box.bottom) / 2 - line) : -entry.intersectionRatio;
        if (!best || distance < best.distance) best = { index, distance };
      }
      // During gaps keep the last active card.
      if (best) setActiveIndex(best.index);
    }, wide
      ? { rootMargin: "-36% 0px -40% 0px" }
      : { root: track.current, threshold: [0.6, 0.9] });
    targets.forEach((target) => observer.observe(target));
    // The finale plays once the closing panel is fully on screen, however short the list is.
    const finale = new IntersectionObserver(([entry]) => setFinal(wide && entry.intersectionRatio > 0.98), { threshold: [0, 0.99] });
    if (finalRef.current) finale.observe(finalRef.current);
    return () => { observer.disconnect(); finale.disconnect(); };
  }, [ids.length]);

  /** Explicit user action only: bring a card's panel into view and move focus to it. */
  function goTo(index: number) {
    const item = items.current[index];
    const card = item ? document.getElementById(cardId(featured[index].slug)) : null;
    if (!item || !card) return;
    const behavior = reducedMotion() ? "auto" : "smooth";
    if (window.matchMedia("(min-width: 1024px)").matches) item.scrollIntoView({ behavior, block: "center" });
    else track.current?.scrollTo({ left: item.offsetLeft - track.current.offsetLeft, behavior });
    setActiveIndex(index);
    card.focus({ preventScroll: true });
  }

  const shown = Math.min(activeIndex, featured.length - 1);
  const states = partStates(ids, shown, preview, final);
  const captionSpot = hotspotById[preview ?? ids[shown]];
  return (
    <div className={styles.anatomyGrid}>
      <div className={styles.diagramColumn}>
        <div className={styles.diagramSticky}>
          <div className={styles.diagram}>
            <AnatomyDiagram featured={ids} states={states} sweep={final} />
            <AnatomyHotspots ids={ids} active={final ? null : ids[shown]} onPreview={setPreview} onSelect={(id) => goTo(ids.indexOf(id))} />
          </div>
          <p className={styles.caption} aria-live="polite">
            {final ? "Every featured part, assembled." : captionSpot && <><span aria-hidden="true">{number(ids.indexOf(captionSpot.id))}</span> {captionSpot.label}</>}
          </p>
        </div>
      </div>
      <div className={styles.cardsColumn}>
        <div className={styles.carouselNav} aria-label="Featured parts" role="group">
          <Button variant="outline" size="sm" onClick={() => goTo(shown - 1)} disabled={shown === 0}>Previous</Button>
          <span aria-live="polite">{number(shown)} / {number(featured.length - 1)}</span>
          <Button variant="outline" size="sm" onClick={() => goTo(shown + 1)} disabled={shown >= featured.length - 1}>Next</Button>
        </div>
        <ol ref={track} className={styles.anatomyTrack} aria-label={current ? `Featured parts for the ${current.name}` : "Featured parts"}>
          {featured.map((product, index) => (
            <AnatomyCard key={product.slug} product={product} spot={hotspotById[product.hotspot]} number={number(index)} bike={current}
              active={!final && index === shown} preview={preview === product.hotspot}
              itemRef={(node) => { items.current[index] = node; }} />
          ))}
        </ol>
        <div ref={finalRef} className={styles.finalPanel}>
          <p>{featured.length < 4 ? "More parts are listed in the catalogue." : "That’s the build. The catalogue has every part we make."}</p>
          <Button asChild size="lg"><Link href={catalogHref(current?.value ?? null)}>Browse all parts</Link></Button>
        </div>
      </div>
    </div>
  );
}
