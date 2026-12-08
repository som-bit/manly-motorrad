import Link from "next/link";
import { HomeMedia } from "@/components/home-media";
import { buildSteps } from "@/lib/home-content";
import styles from "@/app/rider-home.module.css";

/** "Made to order": workshop photo left, three numbered steps right, then the custom enquiry link. */
export function HomeMadeToOrder() {
  return (
    <section className={`${styles.section} ${styles.madeToOrder}`} aria-labelledby="made-title">
      <HomeMedia source={{ shot: "SHOT 06: workshop bench" }} sizes="(min-width: 900px) 700px, 100vw" className={styles.workshopMedia} />
      <div className={styles.madeCopy}>
        <h2 id="made-title" className={styles.sectionTitle}>Made to order</h2>
        <ol className={styles.steps}>
          {buildSteps.map((step, index) => (
            <li key={step.title}>
              <span className={styles.stepNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
        <Link href="/enquiries/new" className="brass-link">Start a custom enquiry <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
