import type { CSSProperties } from "react";
import { AssemblyBikeDefs, PAINT } from "@/features/home/assembly-bike-defs";
import { CHASSIS, FITTING_ORDER } from "@/lib/assembly";
import { ASSEMBLY_ART, ASSEMBLY_VIEWBOX, type AssemblyShape } from "@/lib/assembly-art";
import styles from "@/features/home/rider-home.module.css";

const viewBox = `0 0 ${ASSEMBLY_VIEWBOX.width} ${ASSEMBLY_VIEWBOX.height}`;
const partsById = new Map(ASSEMBLY_ART.map((part) => [part.id, part.shapes]));
const lineClass = (shape: AssemblyShape) => [styles[shape.role], shape.minor ? styles.minorShape : ""].join(" ");
const exhaustPuffs = [
  { x: 182, y: 550, delay: 190, drift: -59, lift: -37 },
  { x: 180, y: 548, delay: 380, drift: -87, lift: -52 },
  { x: 187, y: 551, delay: 610, drift: -99, lift: -41 },
  { x: 216, y: 550, delay: 1290, drift: -123, lift: -54 },
] as const;

function Fill({ shape }: { shape: AssemblyShape }) {
  if (!shape.paint) return null;
  const paint = PAINT[shape.paint];
  if (shape.tube) return <path d={shape.d} fill="none" stroke={paint} strokeWidth={shape.tube} strokeLinecap="round" strokeLinejoin="round" />;
  return <path d={shape.d} fill={paint} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

function Drawing({ shapes }: { shapes: readonly AssemblyShape[] }) {
  const ink = [...shapes.filter((shape) => shape.role !== "detail"), ...shapes.filter((shape) => shape.role === "detail")];
  return (
    <>
      <g className={styles.partPaint}>{shapes.map((shape, index) => <Fill key={index} shape={shape} />)}</g>
      <g className={styles.lines}>
        {ink.map((shape, index) => <path key={index} d={shape.d} className={lineClass(shape)} />)}
      </g>
    </>
  );
}

export function AssemblyBike() {
  return (
    <svg className={styles.bike} viewBox={viewBox} aria-hidden="true">
      <AssemblyBikeDefs />
      <defs>
        <radialGradient id="am-start-glare">
          <stop stopColor="var(--bone)" stopOpacity=".95" />
          <stop offset=".24" stopColor="var(--bone)" stopOpacity=".62" />
          <stop offset=".62" stopColor="var(--brass)" stopOpacity=".3" />
          <stop offset="1" stopColor="var(--brass)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="am-exhaust-smoke">
          <stop stopColor="var(--bone)" stopOpacity=".76" />
          <stop offset=".45" stopColor="var(--bone)" stopOpacity=".34" />
          <stop offset="1" stopColor="var(--bone)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {exhaustPuffs.map(({ x, y, delay, drift, lift }) => (
        <g key={delay} transform={`translate(${x} ${y})`}>
          <g className={styles.exhaustSmoke} style={{ "--smoke-delay": `${delay}ms`, "--smoke-drift": `${drift}px`, "--smoke-lift": `${lift}px` } as CSSProperties}>
            <ellipse cx="-12" cy="0" rx="46" ry="24" fill="url(#am-exhaust-smoke)" />
            <ellipse cx="-38" cy="-9" rx="36" ry="21" fill="url(#am-exhaust-smoke)" opacity=".66" />
            <ellipse cx="9" cy="7" rx="29" ry="16" fill="url(#am-exhaust-smoke)" opacity=".5" />
          </g>
        </g>
      ))}
      <g className={styles.bikeMotion}>
        <ellipse cx="610" cy="654" rx="470" ry="18" fill="url(#am-shadow)" />
        {CHASSIS.map((id) => (
          <g key={id} className={id.endsWith("-wheel") ? styles.bikeWheel : undefined}>
            <Drawing shapes={partsById.get(id) ?? []} />
          </g>
        ))}
        {FITTING_ORDER.map(({ id, x, y, angle }, index) => {
          const shapes = partsById.get(id) ?? [];
          const offset = { "--part-index": index, "--part-x": `${x}px`, "--part-y": `${y}px`, "--part-angle": `${angle}deg` } as CSSProperties;
          return (
            <g key={id} className={styles.assemblyPart} style={offset}>
              <g className={`${styles.partGuide} ${styles.lines}`}>
                {shapes.filter((shape) => shape.role !== "detail").map((shape, i) => <path key={i} d={shape.d} />)}
              </g>
              <g className={styles.movingPart}><Drawing shapes={shapes} /></g>
            </g>
          );
        })}
        <g className={styles.headlightGlare}>
          <ellipse cx="928" cy="262" rx="170" ry="70" fill="url(#am-start-glare)" />
          <circle cx="892" cy="262" r="29" fill="var(--bone)" />
        </g>
      </g>
    </svg>
  );
}
