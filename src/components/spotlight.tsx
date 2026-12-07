"use client";

import { useEffect } from "react";

export function Spotlight() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active: HTMLElement | null = null;
    let point: PointerEvent | undefined;
    let frame = 0;

    function clear() {
      if (!active) return;
      for (const property of ["--cx", "--cy", "--rx", "--ry"]) active.style.removeProperty(property);
      active = null;
    }

    function paint() {
      frame = 0;
      const target = !motion.matches && point?.target instanceof Element
        ? point.target.closest<HTMLElement>("[data-spotlight]") : null;
      if (target !== active) clear();
      if (!target || !point || !target.isConnected) return;
      const box = target.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = Math.max(0, Math.min(1, (point.clientX - box.left) / box.width));
      const y = Math.max(0, Math.min(1, (point.clientY - box.top) / box.height));
      active = target;
      target.style.setProperty("--cx", `${x * 100}%`);
      target.style.setProperty("--cy", `${y * 100}%`);
      // Tilt range matches the mock: at most 3deg on X and 4deg on Y.
      target.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
      target.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
    }

    function move(event: PointerEvent) {
      if (motion.matches || event.pointerType !== "mouse") return;
      point = event;
      if (!frame) frame = window.requestAnimationFrame(paint);
    }

    function reset() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      point = undefined;
      clear();
    }

    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset, { passive: true });
    motion.addEventListener("change", reset);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
      reset();
    };
  }, []);
  return null;
}
