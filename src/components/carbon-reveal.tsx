"use client";

import { useEffect, useRef } from "react";
import { createRevealRenderer, rasterizeSvg, type RevealRenderer } from "@/lib/carbon-reveal-gl";
import styles from "@/app/rider-home.module.css";

type Point = [number, number];

const IDLE_MS = 3000;
const SWEEP_MS = 3600;
/** Mask units healed per ms: the trail lingers ~1s, then closes up. */
const HEAL_PER_MS = 1 / 1800;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** The automatic pass: left to right across the bike, rolling gently around wheel-hub height. */
const sweepAt = (t: number): Point => [-0.08 + 1.16 * easeInOut(t), 0.42 + 0.1 * Math.sin(t * Math.PI * 3)];

/**
 * The hero's liquid carbon reveal. A gooey blob follows the pointer (or a dragging finger) and
 * turns the line-art bike to carbon; the trail heals after about a second. With no input for 3s,
 * and on first load, a slow sweep runs instead. Every listener is passive: the page always scrolls.
 * No WebGL: the CSS mask fallback in rider-home.module.css follows --rx/--ry instead.
 * Reduced motion: nothing runs; CSS shows a static half-and-half split.
 */
export function CarbonReveal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const bike = canvas?.parentElement;
    const zone = canvas?.closest<HTMLElement>("[data-carbon-reveal]");
    const fills = bike?.querySelector<SVGSVGElement>('[data-layer="fills"]');
    if (!canvas || !bike || !zone || !fills) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const radius = coarse ? 0.17 : 0.13;

    let gl: WebGLRenderingContext | null = null;
    let renderer: RevealRenderer | null = null;
    const fallBack = () => { renderer?.dispose(); renderer = null; zone.dataset.mode = "css"; };

    // Pointer state, in the bike box: x right, y down, 0..1.
    let pointer: Point | null = null;
    let previous: Point | null = null;
    let light: Point = [0.5, 0.5];
    let quietSince = performance.now() - IDLE_MS + 600;
    let sweepStart = 0;
    let lastStamp = -Infinity;
    let heal = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    let artToken = 0;

    const toBox = (clientX: number, clientY: number): Point => {
      const box = bike.getBoundingClientRect();
      return [(clientX - box.left) / Math.max(1, box.width), (clientY - box.top) / Math.max(1, box.height)];
    };
    const input = (clientX: number, clientY: number) => {
      pointer = toBox(clientX, clientY);
      quietSince = performance.now();
      if (sweepStart) { sweepStart = 0; previous = null; }
      run();
    };
    const release = () => { pointer = null; quietSince = performance.now(); };

    const resize = () => {
      if (!renderer) return;
      const dpr = coarse ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(bike.clientWidth * dpr));
      const height = Math.max(1, Math.round(bike.clientHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      renderer.resize(width, height, 4.5 * dpr);
      const token = ++artToken;
      rasterizeSvg(fills, width, height).then((art) => {
        if (token !== artToken || !renderer) return;
        renderer.setArt(art);
        zone.dataset.mode = "gl";
      }).catch(fallBack);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;

      let point: Point | null = pointer;
      if (!point && now - quietSince > IDLE_MS) {
        sweepStart ||= now;
        const t = (now - sweepStart) / SWEEP_MS;
        if (t <= 1) point = sweepAt(t);
        else { sweepStart = 0; quietSince = now; }
      }
      if (point) { light = point; lastStamp = now; }

      if (renderer) {
        heal += dt * HEAL_PER_MS;
        // Fade in whole 8-bit steps so the trail still heals at high refresh rates.
        const fade = heal >= 0.008 ? heal : 0;
        if (fade) heal = 0;
        if (point || now - lastStamp < 2000) {
          const flip = (p: Point | null): Point | null => (p ? [p[0], 1 - p[1]] : null);
          renderer.draw({ from: flip(previous ?? point), to: flip(point), fade, radius, light: [light[0], 1 - light[1]] });
        }
      } else {
        zone.style.setProperty("--rx", point ? `${(point[0] * 100).toFixed(1)}%` : "-50%");
        zone.style.setProperty("--ry", point ? `${(point[1] * 100).toFixed(1)}%` : "50%");
      }
      previous = point;
      frame = requestAnimationFrame(tick);
    };
    const run = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick); };

    const onPointer = (event: PointerEvent) => { if (event.pointerType !== "touch") input(event.clientX, event.clientY); };
    const onLeave = (event: PointerEvent) => { if (event.pointerType !== "touch") release(); };
    const onTouch = (event: TouchEvent) => { const touch = event.touches[0]; if (touch) input(touch.clientX, touch.clientY); };
    const onLost = (event: Event) => { event.preventDefault(); fallBack(); };
    const onVisibility = () => run();

    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    const sizes = new ResizeObserver(resize);
    watch.observe(zone);
    sizes.observe(bike);
    zone.addEventListener("pointermove", onPointer, { passive: true });
    zone.addEventListener("pointerleave", onLeave, { passive: true });
    zone.addEventListener("touchstart", onTouch, { passive: true });
    zone.addEventListener("touchmove", onTouch, { passive: true });
    zone.addEventListener("touchend", release, { passive: true });
    zone.addEventListener("touchcancel", release, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", onVisibility);
    // The context is taken a frame later, as in carbon-surface.tsx: a cleanup that runs first
    // (StrictMode, fast navigation) cancels this instead of leaving the canvas with a lost context.
    const start = requestAnimationFrame(() => {
      try {
        gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
      } catch {
        gl = null;
      }
      renderer = gl && createRevealRenderer(gl);
      if (!renderer) zone.dataset.mode = "css";
      resize();
      run();
    });

    return () => {
      cancelAnimationFrame(start);
      cancelAnimationFrame(frame);
      artToken += 1;
      watch.disconnect();
      sizes.disconnect();
      zone.removeEventListener("pointermove", onPointer);
      zone.removeEventListener("pointerleave", onLeave);
      zone.removeEventListener("touchstart", onTouch);
      zone.removeEventListener("touchmove", onTouch);
      zone.removeEventListener("touchend", release);
      zone.removeEventListener("touchcancel", release);
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer?.dispose();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      delete zone.dataset.mode;
      zone.style.removeProperty("--rx");
      zone.style.removeProperty("--ry");
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.revealCanvas} aria-hidden="true" />;
}
