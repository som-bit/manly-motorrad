import { STEP_THRESHOLDS } from "@/lib/assembly";
import styles from "@/app/rider-home.module.css";

/** Four thin carbon steps rising left to right; each lights as the rider fits enough parts. */
export function AssemblySteps({ fitted }: { fitted: number }) {
  return (
    <svg className={styles.steps} viewBox="0 0 160 28" aria-hidden="true" focusable="false">
      {STEP_THRESHOLDS.map((threshold, index) => {
        const x = index * 40;
        const top = 22 - index * 6;
        return (
          <g key={threshold} className={styles.step} data-lit={fitted >= threshold || undefined}>
            <rect x={x + 1} y={top} width="38" height={28 - top} fill="url(#am-weave)" />
            <path d={`M${x + 1} ${top}.5H${x + 39}`} className={styles.stepEdge} />
          </g>
        );
      })}
    </svg>
  );
}
