import { HomeMedia } from "@/features/home/home-media";
import { PhotoCredit } from "@/components/photo-credit";
import type { SiteContent } from "@/data/site-content";
import styles from "@/features/home/rider-home.module.css";

/** "The material": a full-bleed weave photo with one line of copy, bottom-left. */
export function HomeMaterial({ content }: { content: SiteContent["material"] }) {
  return (
    <section className={styles.material} aria-labelledby="material-title">
      <HomeMedia image={content.image} sizes="100vw" className={styles.materialMedia} />
      <div className={styles.materialCopy}>
        <h2 id="material-title" className={styles.kicker}>{content.title}</h2>
        <p className={styles.materialLine}>{content.line}</p>
        {content.image && <PhotoCredit photo={content.image} className={styles.materialCredit} />}
      </div>
    </section>
  );
}
