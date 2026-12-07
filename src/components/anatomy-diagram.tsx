import type { CSSProperties } from "react";
import { PART_IDS, VIEWBOX, stateClass, type PartState } from "@/components/anatomy-sprite";
import { hotspotById, isHotspotId, type HotspotId } from "@/lib/anatomy";
import styles from "@/app/rider-home.module.css";

type Vars = CSSProperties & Record<`--${string}`, string>;

/**
 * State of every part for the current reading position. Parts with no featured product stay
 * as chassis so the bike is always recognisable; earlier parts stay seated and dimmed, later
 * parts wait as faint outlines, and the shown part (or the hovered preview) is brass.
 */
export function partStates(featured: readonly HotspotId[], activeIndex: number, previewId: HotspotId | null, final: boolean) {
  const states: Record<string, PartState> = {};
  for (const id of PART_IDS) {
    const index = isHotspotId(id) ? featured.indexOf(id) : -1;
    if (index === -1) states[id] = "chassis";
    else if (final) states[id] = "assembled";
    else if (previewId) states[id] = id === previewId ? "active" : index <= activeIndex ? "seated" : "outline";
    else states[id] = index === activeIndex ? "active" : index < activeIndex ? "seated" : "outline";
  }
  return states;
}

export function AnatomyDiagram({ featured, states, sweep }: {
  featured: readonly HotspotId[];
  states: Record<string, PartState>;
  sweep: boolean;
}) {
  return (
    <svg className={styles.bikeArt} viewBox={VIEWBOX} aria-hidden="true" focusable="false">
      {/* Faint outlines of the featured parts, always in their mounted position. */}
      {featured.map((id) => <use key={`ghost-${id}`} href={`#ap-${id}`} className={stateClass.ghost} />)}
      {PART_IDS.map((id) => {
        const spot = isHotspotId(id) ? hotspotById[id] : null;
        const style: Vars | undefined = spot ? { "--ox": `${spot.offset[0]}px`, "--oy": `${spot.offset[1]}px` } : undefined;
        return <use key={id} href={`#ap-${id}`} className={`${styles.livePart} ${stateClass[states[id]]}`} style={style} data-state={states[id]} data-part={id} />;
      })}
      <g mask="url(#am-mask)">
        <rect className={styles.sweep} x="-420" y="0" width="360" height="720" fill="url(#am-sweep)" data-run={sweep || undefined} />
      </g>
    </svg>
  );
}
