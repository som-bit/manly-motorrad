import type { ReactNode } from "react";
import { AssemblyBike } from "@/components/assembly-bike";
import { AssemblyGame } from "@/components/assembly-game";
import { AssemblyLight } from "@/components/assembly-light";
import { AssemblyTilt } from "@/components/assembly-tilt";
import styles from "@/app/rider-home.module.css";

/**
 * Home hero: copy plus a small assembly game. Above the "Scroll to assemble" line the bike takes
 * scroll gestures to fit parts; below it the page scrolls normally (assembly-game.tsx).
 */
export function AssemblyHero({ children }: { children: ReactNode }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroCopy}>{children}</div>
      <AssemblyGame>
        <AssemblyBike />
      </AssemblyGame>
      <AssemblyLight />
      <AssemblyTilt />
    </section>
  );
}
