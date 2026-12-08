import type { ReactNode } from "react";
import { AssemblyBikeDefs, PAINT } from "@/components/assembly-bike-defs";
import { BIKE_PARTS, BIKE_SILHOUETTE } from "@/lib/assembly";
import { ASSEMBLY_VIEWBOX, type AssemblyShape } from "@/lib/assembly-art";
import styles from "@/app/rider-home.module.css";

const viewBox = `0 0 ${ASSEMBLY_VIEWBOX.width} ${ASSEMBLY_VIEWBOX.height}`;
/** Outlines first, fine details over them. */
const inkOrder = (shapes: readonly AssemblyShape[]) => [...shapes.filter((shape) => shape.role !== "detail"), ...shapes.filter((shape) => shape.role === "detail")];
const lineClass = (shape: AssemblyShape) => [styles[shape.role], shape.minor ? styles.minorShape : ""].join(" ");

function Fill({ shape }: { shape: AssemblyShape }) {
  if (!shape.paint) return null;
  const paint = PAINT[shape.paint];
  if (shape.tube) return <path d={shape.d} fill="none" stroke={paint} strokeWidth={shape.tube} strokeLinecap="round" strokeLinejoin="round" />;
  return <path d={shape.d} fill={paint} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

/** The silhouette in a given paint: the carbon layer for the CSS fallbacks. */
function Silhouette({ paint }: { paint: string }) {
  return BIKE_SILHOUETTE.map((shape, index) => shape.tube
    ? <path key={index} d={shape.d} fill="none" stroke={paint} strokeWidth={shape.tube} strokeLinecap="round" strokeLinejoin="round" />
    : <path key={index} d={shape.d} fill={paint} fillRule={shape.evenodd ? "evenodd" : undefined} />);
}

/**
 * The hero café racer, fully assembled, in three stacked layers that share one box:
 * painted fills (also rasterised as the WebGL reveal's base), the carbon layer for the CSS
 * fallbacks, then the reveal canvas (children), then the line art on top.
 */
export function AssemblyBike({ children }: { children?: ReactNode }) {
  return (
    <div className={styles.bike}>
      <svg className={styles.bikeLayer} data-layer="fills" viewBox={viewBox} aria-hidden="true">
        <AssemblyBikeDefs />
        <ellipse cx="610" cy="654" rx="470" ry="18" fill="url(#am-shadow)" />
        {BIKE_PARTS.map((part) => <g key={part.id}>{part.shapes.map((shape, index) => <Fill key={index} shape={shape} />)}</g>)}
      </svg>
      <svg className={`${styles.bikeLayer} ${styles.weaveLayer}`} viewBox={viewBox} aria-hidden="true">
        <Silhouette paint="url(#am-weave)" />
      </svg>
      {children}
      <svg className={styles.bikeLayer} viewBox={viewBox} role="img" aria-labelledby="hero-bike-title">
        <title id="hero-bike-title">A café racer in line art. Move across it, or drag a finger, to see it in carbon fibre.</title>
        {BIKE_PARTS.map((part) => (
          <g key={part.id} className={styles.lines}>
            {inkOrder(part.shapes).map((shape, index) => <path key={index} d={shape.d} className={lineClass(shape)} />)}
          </g>
        ))}
      </svg>
    </div>
  );
}
