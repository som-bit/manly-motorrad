import Link from "next/link";
import { HomeMedia } from "@/components/home-media";
import type { SiteContent } from "@/data/site-content";
import styles from "@/app/rider-home.module.css";

/** "Made to order": workshop photo left, three numbered steps right, then the custom enquiry link. */
export function HomeMadeToOrder({ content }: { content: SiteContent["madeToOrder"] }) {
  return (
    <section className={`${styles.section} ${styles.madeToOrder}`} aria-labelledby="made-title">
      <HomeMedia image={content.image} sizes="(min-width: 900px) 700px, 100vw" className={styles.workshopMedia} />
      <div className={styles.madeCopy}>
        <h2 id="made-title" className={styles.sectionTitle}>{content.title}</h2>
        <ol className={styles.steps}>
          {content.steps.map((step, index) => (
            <li key={step.title}>
              <span className={styles.stepNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
        <Link href={content.cta.href} className="brass-link">{content.cta.label} <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
