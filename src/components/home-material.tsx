import { HomeMedia } from "@/components/home-media";
import styles from "@/app/rider-home.module.css";

/** "The material": a full-bleed weave macro with one line of copy, bottom-left. */
export function HomeMaterial() {
  return (
    <section className={styles.material} aria-labelledby="material-title">
      <HomeMedia source={{ shot: "SHOT 01: weave macro" }} sizes="100vw" className={styles.materialMedia} />
      <div className={styles.materialCopy}>
        <h2 id="material-title" className={styles.kicker}>The material</h2>
        <p className={styles.materialLine}>Twill laid by hand, one sheet at a time.</p>
      </div>
    </section>
  );
}
