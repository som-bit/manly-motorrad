"use client";

import { useEffect } from "react";

const MAX_YAW = 3.5;
const MAX_PITCH = 2.5;

/**
 * A small camera tilt over the bike that follows a fine pointer, plus --px/--py for parallax:
 * parts still waiting to be fitted drift further than the chassis. One eased rAF loop that
 * stops when it settles; transform-only, so it stays on the compositor.
 */
export function AssemblyTilt() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const zone = document.querySelector<HTMLElement>("[data-assembly-zone]");
    const svg = zone?.querySelector<SVGSVGElement>("[data-assembly-bike] svg");
    if (!zone || !svg) return;
    let frame = 0;
    let target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    const apply = () => {
      now.x += (target.x - now.x) * 0.12;
      now.y += (target.y - now.y) * 0.12;
      const settled = Math.abs(target.x - now.x) < 0.001 && Math.abs(target.y - now.y) < 0.001;
      if (settled) { now.x = target.x; now.y = target.y; }
      svg.style.transform = `perspective(1400px) rotateY(${(now.x * MAX_YAW).toFixed(2)}deg) rotateX(${(-now.y * MAX_PITCH).toFixed(2)}deg)`;
      svg.style.setProperty("--px", now.x.toFixed(3));
      svg.style.setProperty("--py", now.y.toFixed(3));
      frame = settled ? 0 : requestAnimationFrame(apply);
    };
    const run = () => { if (!frame) frame = requestAnimationFrame(apply); };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const box = zone.getBoundingClientRect();
      target = { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: ((event.clientY - box.top) / box.height) * 2 - 1 };
      run();
    };
    const onLeave = () => { target = { x: 0, y: 0 }; run(); };
    zone.addEventListener("pointermove", onMove, { passive: true });
    zone.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerleave", onLeave);
      svg.style.removeProperty("transform");
    };
  }, []);
  return null;
}
