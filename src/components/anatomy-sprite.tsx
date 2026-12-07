import type { CSSProperties } from "react";
import { ASSEMBLY_ART, ASSEMBLY_VIEWBOX, type AssemblyShape } from "@/lib/assembly-art";
import styles from "@/app/rider-home.module.css";

/**
 * Defines every line-art part once (ids `ap-<part>`) plus the carbon weave, so the hero,
 * the anatomy diagram and each card's mini diagram are cheap `<use>` references. Paint is
 * driven by inherited custom properties (--am-*) set by a state class on each `<use>`.
 * Rendered once per page; hidden with zero size (not display:none) so its patterns still paint.
 */
export type PartState = "chassis" | "outline" | "active" | "seated" | "assembled" | "ghost";

export const PART_IDS = ASSEMBLY_ART.map((part) => part.id);
/** The drawing is 1200x720 but the bike occupies x 180–1055, y 174–650; crop to it with a margin. */
export const ART_BOX = { x: 150, y: 140, width: 940, height: 540 } as const;
export const VIEWBOX = `${ART_BOX.x} ${ART_BOX.y} ${ART_BOX.width} ${ART_BOX.height}`;

export const stateClass: Record<PartState, string> = {
  chassis: styles.stChassis,
  outline: styles.stOutline,
  active: styles.stActive,
  seated: styles.stSeated,
  assembled: styles.stAssembled,
  ghost: styles.stGhost,
};

function Shape({ shape }: { shape: AssemblyShape }) {
  if (shape.role === "detail") return <path d={shape.d} className={shape.minor ? `${styles.amDetail} ${styles.amMinor}` : styles.amDetail} />;
  return <path d={shape.d} pathLength={1} className={shape.role === "accent" ? styles.amAccent : styles.amLine} />;
}

function Fill({ shape }: { shape: AssemblyShape }) {
  if (!shape.paint) return null;
  return shape.tube
    ? <path d={shape.d} className={styles.amTube} strokeWidth={shape.tube} />
    : <path d={shape.d} className={styles.amFill} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

export function AnatomySprite() {
  const white = { "--am-fill": "#fff", "--am-fill-o": "1", "--am-stroke": "#fff", "--am-accent": "#fff", "--am-detail": "transparent", "--am-draw": "0" } as CSSProperties;
  return (
    <svg className={styles.sprite} aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        <pattern id="am-weave" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <rect width="12" height="12" fill="#090909" />
          <rect width="6" height="3" fill="#1c1c1c" />
          <rect x="6" y="3" width="6" height="3" fill="#1c1c1c" />
          <rect y="6" width="3" height="6" fill="#121212" />
          <rect x="3" y="6" width="3" height="6" fill="#171717" />
          <rect x="6" y="9" width="6" height="3" fill="#1c1c1c" />
        </pattern>
        <linearGradient id="am-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9a24d" stopOpacity="0" />
          <stop offset=".5" stopColor="#d9c08a" stopOpacity=".32" />
          <stop offset="1" stopColor="#c9a24d" stopOpacity="0" />
        </linearGradient>
        {ASSEMBLY_ART.map((part) => (
          <g key={part.id} id={`ap-${part.id}`}>
            <g>{part.shapes.map((shape, index) => <Fill key={index} shape={shape} />)}</g>
            <g>{part.shapes.map((shape, index) => <Shape key={index} shape={shape} />)}</g>
          </g>
        ))}
        <mask id="am-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={ASSEMBLY_VIEWBOX.width} height={ASSEMBLY_VIEWBOX.height}>
          <g style={white}>{PART_IDS.map((id) => <use key={id} href={`#ap-${id}`} />)}</g>
        </mask>
      </defs>
    </svg>
  );
}

/** A static bike: every part drawn in the given state (default: fully assembled). Needs <AnatomySprite /> on the page. */
export function StaticBike({ states = {}, fallback = "assembled", title, className }: {
  states?: Partial<Record<string, PartState>>;
  fallback?: PartState;
  title?: string;
  className?: string;
}) {
  return (
    <svg className={`${styles.bikeArt} ${className ?? ""}`} viewBox={VIEWBOX} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title && <title>{title}</title>}
      {PART_IDS.map((id) => <use key={id} href={`#ap-${id}`} className={stateClass[states[id] ?? fallback]} />)}
    </svg>
  );
}
