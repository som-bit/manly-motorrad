import type { CSSProperties } from "react";
import { AssemblyBikeDefs, PAINT } from "@/components/assembly-bike-defs";
import { CHASSIS, EXPLODED, GAME_PARTS } from "@/lib/assembly";
import { ASSEMBLY_ART, ASSEMBLY_VIEWBOX, type AssemblyArtPart, type AssemblyShape } from "@/lib/assembly-art";
import styles from "@/app/rider-home.module.css";

type Vars = CSSProperties & Record<`--${string}`, string>;

function Fill({ shape }: { shape: AssemblyShape }) {
  if (!shape.paint) return null;
  const paint = PAINT[shape.paint];
  if (shape.tube) return <path d={shape.d} fill="none" stroke={paint} strokeWidth={shape.tube} strokeLinecap="round" strokeLinejoin="round" />;
  return <path d={shape.d} fill={paint} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

const lineClass = (shape: AssemblyShape) => [styles[shape.role], shape.minor ? styles.minorShape : ""].join(" ");
const outlines = (part: AssemblyArtPart) => part.shapes.filter((shape) => shape.role !== "detail");
const details = (part: AssemblyArtPart) => part.shapes.filter((shape) => shape.role === "detail");
const byId = new Map(ASSEMBLY_ART.map((part) => [part.id, part]));

function Drawing({ part }: { part: AssemblyArtPart }) {
  const carbon = part.shapes.filter((shape) => shape.paint === "carbon");
  return (
    <>
      <g className={styles.fills}>
        {part.shapes.map((shape, index) => <Fill key={index} shape={shape} />)}
        {carbon.map((shape, index) => <path key={`light-${index}`} d={shape.d} fill="url(#am-carbon-light)" />)}
      </g>
      <g className={styles.lines}>{outlines(part).map((shape, index) => <path key={index} d={shape.d} className={lineClass(shape)} />)}</g>
      <g className={styles.details}>{details(part).map((shape, index) => <path key={index} d={shape.d} className={lineClass(shape)} />)}</g>
    </>
  );
}

/**
 * The hero café racer. The chassis is drawn from the start; each game part waits at its exploded
 * offset and is pulled in by --e / --d / --f, which assembly-game.tsx writes per frame.
 */
export function AssemblyBike() {
  const mask = ASSEMBLY_ART.flatMap((part) => part.shapes.filter((shape) => shape.paint).map((shape, index) => (
    shape.tube
      ? <path key={`${part.id}-${index}`} d={shape.d} fill="none" stroke="#fff" strokeWidth={shape.tube} strokeLinecap="round" />
      : <path key={`${part.id}-${index}`} d={shape.d} fill="#fff" fillRule={shape.evenodd ? "evenodd" : undefined} />
  )));

  return (
    <div className={styles.bike} data-assembly-bike>
      <svg className={styles.bikeSvg} viewBox={`0 0 ${ASSEMBLY_VIEWBOX.width} ${ASSEMBLY_VIEWBOX.height}`} role="img" aria-labelledby="assembly-title">
        <title id="assembly-title">A café racer drawn as a blueprint: frame, engine and wheels, with the exhaust, headlight, tank, seat, tail, rear hugger and carbon front fender fitted one by one.</title>
        <AssemblyBikeDefs mask={mask} />
        <ellipse className={styles.ground} cx="610" cy="654" rx="470" ry="18" fill="url(#am-shadow)" />
        {CHASSIS.map((id) => {
          const part = byId.get(id);
          return part && <g key={id} className={styles.chassis} data-chassis={id}><Drawing part={part} /></g>;
        })}
        {GAME_PARTS.map((id, index) => {
          const part = byId.get(id);
          if (!part) return null;
          const offset = EXPLODED[id];
          const vars: Vars = { "--dx": `${offset.dx}px`, "--dy": `${offset.dy}px`, "--rot": `${offset.rotate}deg`, "--scale": String(offset.scale), "--e": "0", "--d": "0", "--f": "0" };
          return (
            <g key={id} className={styles.part} data-game-part={id} data-index={index} style={vars}>
              <g className={styles.ghost} aria-hidden="true">{outlines(part).map((shape, i) => <path key={i} d={shape.d} />)}</g>
              <g className={styles.moving}><Drawing part={part} /></g>
              {part.dimension?.text && <g className={styles.callout} aria-hidden="true"><path d={part.dimension.path} /></g>}
            </g>
          );
        })}
        <g mask="url(#am-bike-mask)" aria-hidden="true">
          <rect className={`${styles.sweep} ${styles.sweepSoft}`} x="-760" y="0" width="720" height="720" fill="url(#am-sweep-soft)" />
          <rect className={styles.sweep} x="-460" y="0" width="420" height="720" fill="url(#am-sweep)" />
        </g>
      </svg>
      {GAME_PARTS.map((id) => {
        const dimension = byId.get(id)?.dimension;
        return dimension?.text && (
          <span key={id} className={styles.calloutLabel} data-callout={id} data-anchor={dimension.anchor} aria-hidden="true"
            style={{ left: `${(dimension.x / ASSEMBLY_VIEWBOX.width) * 100}%`, top: `${(dimension.y / ASSEMBLY_VIEWBOX.height) * 100}%` }}>
            {dimension.text}
          </span>
        );
      })}
    </div>
  );
}
