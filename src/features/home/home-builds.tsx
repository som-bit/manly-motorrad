import { HomeMedia } from "@/features/home/home-media";
import { TextPlaceholder } from "@/components/text-placeholder";
import type { RecentBuild } from "@/lib/home-content";
import styles from "@/features/home/rider-home.module.css";

/** "Recent builds": the newest product photos the owner uploaded, each captioned with the bike and the part. */
export function HomeBuilds({ title, builds }: { title: string; builds: RecentBuild[] }) {
  return (
    <section className={`${styles.section} ${styles.lastSection}`} aria-labelledby="builds-title">
      <h2 id="builds-title" className={styles.sectionTitle} data-carbon-text>{title}</h2>
      <ul className={styles.builds}>
        {builds.map((build) => (
          <li key={build.key}>
            <figure className={styles.build}>
              <HomeMedia image={build.image} sizes="(min-width: 900px) 400px, 100vw" className={styles.buildMedia} />
              <figcaption>
                {build.part
                  ? <>{build.bike && <span className={styles.buildBike}>{build.bike}</span>}<span className={styles.buildPart}>{build.part}</span></>
                  : <TextPlaceholder label="Build details coming soon" />}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
