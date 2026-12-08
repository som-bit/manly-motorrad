import { HomeMedia } from "@/components/home-media";
import { PhotoCredit } from "@/components/photo-credit";
import { recentBuilds } from "@/lib/home-content";
import styles from "@/app/rider-home.module.css";

/** "Recent builds": three install photos, each captioned with the bike and the part. */
export function HomeBuilds() {
  return (
    <section className={`${styles.section} ${styles.lastSection}`} aria-labelledby="builds-title">
      <h2 id="builds-title" className={styles.sectionTitle}>Recent builds</h2>
      <ul className={styles.builds}>
        {recentBuilds.map((build, index) => (
          <li key={build.photo?.src ?? build.shot ?? index}>
            <figure className={styles.build}>
              <HomeMedia source={build} sizes="(min-width: 900px) 400px, 100vw" className={styles.buildMedia} />
              <figcaption>
                <span className={styles.buildBike}>{build.bike}</span>
                <span className={styles.buildPart}>{build.part}</span>
                {build.photo && <PhotoCredit photo={build.photo} className={styles.credit} />}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
