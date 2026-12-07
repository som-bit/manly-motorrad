import type { CSSProperties } from "react";
import { AssemblyBikeDefs, PAINT } from "@/components/assembly-bike-defs";
import { ASSEMBLY_FINALE, ASSEMBLY_MOTION, partPhases } from "@/lib/assembly";
import { ASSEMBLY_ART, ASSEMBLY_VIEWBOX, type AssemblyShape } from "@/lib/assembly-art";
import styles from "@/app/rider-home.module.css";

type Vars = CSSProperties & Record<`--${string}`, string>;

/** Props that place an element on the pinned scroll: CSS timeline range plus data for the JS fallback. */
function step([from, to]: readonly [number, number], extra: Vars = {}) {
  const style: Vars = { ...extra, "--r0": `${(from * 100).toFixed(1)}%`, "--r1": `${(to * 100).toFixed(1)}%` };
  return { style, "data-assembly-step": "", "data-from": from, "data-to": to };
}

function Fill({ shape }: { shape: AssemblyShape }) {
  if (!shape.paint) return null;
  const paint = PAINT[shape.paint];
  if (shape.tube) return <path d={shape.d} fill="none" stroke={paint} strokeWidth={shape.tube} strokeLinecap="round" strokeLinejoin="round" />;
  return <path d={shape.d} fill={paint} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

const lineClass = (shape: AssemblyShape) => [styles[shape.role], shape.minor ? styles.minorShape : ""].join(" ");

export function AssemblyBike() {
  const parts = ASSEMBLY_ART.map((part) => ({ part, motion: ASSEMBLY_MOTION[part.id] })).filter(({ motion }) => motion);
  const mask = parts.flatMap(({ part }) => part.shapes.filter((shape) => shape.paint).map((shape, index) => (
    shape.tube
      ? <path key={`${part.id}-${index}`} d={shape.d} fill="none" stroke="#fff" strokeWidth={shape.tube} strokeLinecap="round" />
      : <path key={`${part.id}-${index}`} d={shape.d} fill="#fff" fillRule={shape.evenodd ? "evenodd" : undefined} />
  )));

  return (
    <div className={styles.bike}>
    <svg className={styles.bikeSvg} viewBox={`0 0 ${ASSEMBLY_VIEWBOX.width} ${ASSEMBLY_VIEWBOX.height}`} role="img" aria-labelledby="assembly-title">
      <title id="assembly-title">A café racer drawn as a blueprint, assembling from its parts: frame, engine, tank, seat, exhaust, wheels and carbon fibre tail, hugger and front fender.</title>
      <AssemblyBikeDefs mask={mask} />
      <ellipse className={styles.ground} cx="610" cy="654" rx="470" ry="18" fill="url(#am-shadow)" {...step(ASSEMBLY_FINALE.ground)} />
      {parts.map(({ part, motion }) => {
        const phases = partPhases(motion);
        const vars: Vars = { "--dx": `${motion.dx}px`, "--dy": `${motion.dy}px`, "--rot": `${motion.rotate}deg`, "--scale": String(motion.scale) };
        const carbon = part.shapes.some((shape) => shape.paint === "carbon");
        return (
          <g key={part.id} className={styles.part} data-minor={motion.minor || undefined} style={vars}>
            <g className={styles.flyX} {...step(phases.fly)}>
              <ellipse className={styles.partShadow} cx={motion.shadow[0]} cy="666" rx={motion.shadow[1]} ry="14" fill="url(#am-shadow)" {...step(phases.fly)} />
              <g className={styles.flyY} {...step(phases.fly)}>
                <g className={styles.fills} {...step(phases.fill)}>
                  {part.shapes.map((shape, index) => <Fill key={index} shape={shape} />)}
                  {carbon && part.shapes.filter((shape) => shape.paint === "carbon").map((shape, index) => (
                    <path key={`light-${index}`} d={shape.d} fill="url(#am-carbon-light)" />
                  ))}
                </g>
                <g className={styles.ghost} aria-hidden="true">
                  {part.shapes.filter((shape) => shape.role !== "detail").map((shape, index) => <path key={index} d={shape.d} />)}
                </g>
                <g className={styles.lines} {...step(phases.draw)}>
                  {part.shapes.filter((shape) => shape.role !== "detail").map((shape, index) => <path key={index} d={shape.d} pathLength={1} className={lineClass(shape)} />)}
                </g>
                <g className={styles.details} {...step(phases.fill)}>
                  {part.shapes.filter((shape) => shape.role === "detail").map((shape, index) => <path key={index} d={shape.d} className={lineClass(shape)} />)}
                </g>
              </g>
            </g>
            {part.dimension?.text && (
              <g className={styles.callout} {...step(phases.callout)} aria-hidden="true">
                <path d={part.dimension.path} />
              </g>
            )}
          </g>
        );
      })}
      <g mask="url(#am-bike-mask)" aria-hidden="true">
        <rect className={styles.sweep} x="-420" y="0" width="360" height="720" fill="url(#am-sweep)" {...step(ASSEMBLY_FINALE.sweep)} />
      </g>
    </svg>
    {parts.map(({ part, motion }) => part.dimension?.text && (
      <span
        key={part.id}
        className={styles.calloutLabel}
        data-anchor={part.dimension.anchor}
        {...step(partPhases(motion).callout, { left: `${(part.dimension.x / ASSEMBLY_VIEWBOX.width) * 100}%`, top: `${(part.dimension.y / ASSEMBLY_VIEWBOX.height) * 100}%` } as Vars)}
        aria-hidden="true"
      >
        {part.dimension.text}
      </span>
    ))}
    </div>
  );
}
