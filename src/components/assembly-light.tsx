"use client";

import { useEffect } from "react";

/**
 * Moves the carbon highlight on the hero's fender, hugger and tail with the pointer or finger,
 * matching the light on the page's carbon surface. One rAF-throttled attribute write per frame.
 */
export function AssemblyLight() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg = document.querySelector<SVGSVGElement>("[data-assembly-track] svg");
    const light = svg?.querySelector<SVGRadialGradientElement>("#am-carbon-light");
    if (!svg || !light) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(x, y).matrixTransform(matrix.inverse());
      light.setAttribute("cx", point.x.toFixed(0));
      light.setAttribute("cy", point.y.toFixed(0));
    };
    const onPointer = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);
  return null;
}
