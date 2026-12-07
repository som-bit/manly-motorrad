"use client";

import type { CSSProperties } from "react";
import { ART_BOX } from "@/components/anatomy-sprite";
import { hotspotById, type HotspotId } from "@/lib/anatomy";
import styles from "@/app/rider-home.module.css";

/**
 * Labelled buttons over the diagram. Hover or focus previews the part and its card in place;
 * click, Enter or Space asks the parent to bring that card's panel into view.
 */
export function AnatomyHotspots({ ids, active, onPreview, onSelect }: {
  ids: readonly HotspotId[];
  active: HotspotId | null;
  onPreview: (id: HotspotId | null) => void;
  onSelect: (id: HotspotId) => void;
}) {
  return (
    <ul className={styles.hotspots} aria-label="Parts on the bike">
      {ids.map((id, index) => {
        const spot = hotspotById[id];
        const position = { left: `${((spot.marker[0] - ART_BOX.x) / ART_BOX.width) * 100}%`, top: `${((spot.marker[1] - ART_BOX.y) / ART_BOX.height) * 100}%` } as CSSProperties;
        const number = String(index + 1).padStart(2, "0");
        return (
          <li key={id} style={position}>
            <button type="button" className={styles.hotspot} data-active={id === active || undefined}
              aria-current={id === active ? "step" : undefined}
              onPointerEnter={() => onPreview(id)} onPointerLeave={() => onPreview(null)}
              onFocus={() => onPreview(id)} onBlur={() => onPreview(null)}
              onClick={() => onSelect(id)}>
              <span className={styles.hotspotDot} aria-hidden="true">{number}</span>
              <span className="sr-only">{`Part ${number}: ${spot.label}. Show this part`}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
