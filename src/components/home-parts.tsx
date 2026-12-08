import Link from "next/link";
import { HomeMedia } from "@/components/home-media";
import { PhotoCredit } from "@/components/photo-credit";
import type { PartTile } from "@/lib/home-content";
import styles from "@/app/rider-home.module.css";

/** "Shop by part": one large tile (two thirds) beside three stacked smaller ones. Photo-led, mono labels. */
export function HomeParts({ tiles }: { tiles: PartTile[] }) {
  return (
    <section className={styles.section} aria-labelledby="parts-title">
      <h2 id="parts-title" className={styles.sectionTitle}>Shop by part</h2>
      <ul className={styles.partGrid}>
        {tiles.map((tile, index) => (
          <li key={tile.label} className={index === 0 ? styles.partLead : styles.partSmall}>
            <Link href={tile.href} className={styles.partLink}>
              <HomeMedia source={tile} sizes={index === 0 ? "(min-width: 900px) 800px, 100vw" : "(min-width: 900px) 400px, 40vw"} className={styles.partMedia} />
              <span className={styles.partText}>
                <span className={styles.partLabel}>{tile.label} <span aria-hidden="true">→</span></span>
                <span className={styles.partNote}>{tile.note}</span>
              </span>
            </Link>
            {tile.photo && <PhotoCredit photo={tile.photo} className={styles.credit} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
