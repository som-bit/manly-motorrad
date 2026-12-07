"use client";

import { useEffect } from "react";

/**
 * Drives the hero assembly in browsers without CSS scroll-driven animations.
 * The CSS animations stay paused; a negative animation-delay sets each step's progress.
 */
export function AssemblyScrollFallback() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = document.querySelector<HTMLElement>("[data-assembly-track]");
    if (!track) return;
    const steps = Array.from(track.querySelectorAll<HTMLElement>("[data-assembly-step]")).map((element) => ({
      element,
      from: Number(element.dataset.from ?? 0),
      to: Number(element.dataset.to ?? 1),
    }));
    track.dataset.assemblyDriver = "js";
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = track.getBoundingClientRect();
      const stage = track.firstElementChild?.getBoundingClientRect().height ?? window.innerHeight;
      const distance = Math.max(1, rect.height - stage);
      const top = Number.parseFloat(getComputedStyle(track.firstElementChild ?? track).top) || 0;
      const progress = Math.min(1, Math.max(0, (top - rect.top) / distance));
      for (const { element, from, to } of steps) {
        const local = Math.min(1, Math.max(0, (progress - from) / Math.max(0.001, to - from)));
        element.style.animationDelay = `${(-local * 0.999).toFixed(4)}s`;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      delete track.dataset.assemblyDriver;
    };
  }, []);
  return null;
}
