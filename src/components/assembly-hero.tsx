import type { ReactNode } from "react";
import { AssemblyBike } from "@/components/assembly-bike";
import { AssemblyGame } from "@/components/assembly-game";
import { FITTING_ORDER } from "@/lib/assembly";
import styles from "@/app/rider-home.module.css";

export function AssemblyHero({ children }: { children: ReactNode }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroCopy} data-carbon-shade>{children}</div>
      <AssemblyGame parts={FITTING_ORDER.map(({ label }) => label)}>
        <AssemblyBike />
      </AssemblyGame>
    </section>
  );
}
