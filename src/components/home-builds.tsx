import { HomeMedia } from "@/components/home-media";
import { TextPlaceholder } from "@/components/text-placeholder";
import type { SiteContent } from "@/data/site-content";
import styles from "@/app/rider-home.module.css";

/** "Recent builds": three install photos, each captioned with the bike and the part. */
export function HomeBuilds({ content }: { content: SiteContent["builds"] }) {
  return (
    <section className={`${styles.section} ${styles.lastSection}`} aria-labelledby="builds-title">
      <h2 id="builds-title" className={styles.sectionTitle} data-carbon-text>{content.title}</h2>
      <ul className={styles.builds}>
        {content.items.map((build, index) => (
          <li key={build.image?.src ?? index}>
            <figure className={styles.build}>
              <HomeMedia image={build.image} sizes="(min-width: 900px) 400px, 100vw" className={styles.buildMedia} />
              <figcaption>
                {build.bike && build.part
                  ? <><span className={styles.buildBike}>{build.bike}</span><span className={styles.buildPart}>{build.part}</span></>
                  : <TextPlaceholder label="Build details coming soon" />}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
