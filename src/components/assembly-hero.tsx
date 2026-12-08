import type { ReactNode } from "react";
import { AssemblyBike } from "@/components/assembly-bike";
import { CarbonRevealLoader } from "@/components/carbon-reveal-loader";
import styles from "@/app/rider-home.module.css";

/**
 * Home hero: copy on the left (stacked above on mobile) and the line-art café racer, which turns
 * to carbon under the pointer (carbon-reveal.tsx). The page scrolls normally everywhere.
 */
export function AssemblyHero({ children }: { children: ReactNode }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroCopy} data-carbon-shade>{children}</div>
      <div className={styles.bikeFrame} data-carbon-reveal>
        <AssemblyBike>
          <CarbonRevealLoader />
        </AssemblyBike>
      </div>
    </section>
  );
}
