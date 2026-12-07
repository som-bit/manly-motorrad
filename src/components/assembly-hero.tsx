import type { ReactNode } from "react";
import { AssemblyBike } from "@/components/assembly-bike";
import { AssemblyLight } from "@/components/assembly-light";
import { AssemblyScrollFallback } from "@/components/assembly-scroll-fallback";
import { ASSEMBLY_FINALE } from "@/lib/assembly";
import styles from "@/app/rider-home.module.css";

/**
 * Pinned hero: a blueprint café racer assembles as the rider scrolls, finishing as the next
 * section's heading rises into the reserved band below the stage. CSS scroll-driven animations
 * do the work; browsers without them get a small rAF driver. Reduced motion shows the finished bike.
 */
export function AssemblyHero({ children }: { children: ReactNode }) {
  const [cueFrom, cueTo] = ASSEMBLY_FINALE.cue;
  return (
    <section className={styles.assemblyTrack} data-assembly-track aria-labelledby="hero-title">
      <div className={styles.assemblyStage} data-assembly-stage>
        <div className={styles.heroCopy}>{children}</div>
        <div className={styles.bikeFrame}>
          <AssemblyBike />
        </div>
        <p
          className={styles.scrollCue}
          style={{ "--r0": `${cueFrom * 100}%`, "--r1": `${cueTo * 100}%` } as React.CSSProperties}
          data-assembly-step=""
          data-from={cueFrom}
          data-to={cueTo}
          aria-hidden="true"
        >
          <span />Scroll to assemble
        </p>
      </div>
      <AssemblyScrollFallback />
      <AssemblyLight />
    </section>
  );
}
