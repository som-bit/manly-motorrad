"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { createRenderer, SHADE_FEATHER, SHADE_SELECTOR, SHADE_SLOTS, TEXT_LIGHT_FEATHER } from "@/lib/carbon-surface-gl";

// The WebGL renderer and shader live in lib/carbon-surface-gl.ts.

export function CarbonSurface({ intensity = "full" }: { intensity?: "full" | "calm" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const calm = intensity === "calm" || pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    const element = canvasRef.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;
    const canvas: HTMLCanvasElement = element;
    const surface: HTMLElement = parent;
    const root = document.documentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    let gl: WebGLRenderingContext | null = null;
    let renderer: ReturnType<typeof createRenderer> = null;
    let frame = 0;
    let previous = 0;
    let lastInput = performance.now();
    let x = 0.5, y = 0.7, targetX = x, targetY = y;
    let boost = 0, parity = 0;
    let fallbackX = "", fallbackY = "", fallbackGlow = "";
    let scale = 1;
    const shadeRects = new Float32Array(SHADE_SLOTS * 4);
    let shaded: Element[] = [];
    let textTargets: Element[] = [];
    let targetsReadAt = -Infinity;

    // Re-read the elements after client-side navigation and measure their current positions on draw.
    function refreshTargets() {
      const now = performance.now();
      if (now - targetsReadAt <= 500) return;
      shaded = Array.from(document.querySelectorAll(SHADE_SELECTOR));
      textTargets = Array.from(document.querySelectorAll("[data-carbon-text]"));
      targetsReadAt = now;
    }

    function measureShade() {
      shadeRects.fill(-1e5);
      let slot = 0;
      for (const element of shaded) {
        if (slot === SHADE_SLOTS) break;
        const box = element.getBoundingClientRect();
        if (!box.width || box.bottom < 0 || box.top > window.innerHeight) continue;
        shadeRects.set([box.left * scale, canvas.height - box.bottom * scale, box.right * scale, canvas.height - box.top * scale], slot * 4);
        slot += 1;
      }
      return shadeRects;
    }

    // Fade the light as its centre approaches copy and restore it over the surrounding weave.
    function lightGainNearText(lightX: number, lightY: number) {
      if (!textTargets.length) return 1;
      const viewportHeight = canvas.clientHeight;
      const px = lightX * canvas.clientWidth;
      const py = (1 - lightY) * viewportHeight;
      let nearestDistance = TEXT_LIGHT_FEATHER;
      for (const target of textTargets) {
        const { left, top, right, bottom, width } = target.getBoundingClientRect();
        if (!width || bottom <= 0 || top >= viewportHeight) continue;
        const distance = Math.hypot(Math.max(left - px, 0, px - right), Math.max(top - py, 0, py - bottom));
        nearestDistance = Math.min(distance, nearestDistance);
        if (nearestDistance === 0) break;
      }
      const proximity = 1 - nearestDistance / TEXT_LIGHT_FEATHER;
      return 1 - 0.78 * proximity * proximity * (3 - 2 * proximity);
    }

    function draw() {
      refreshTargets();
      const still = motion.matches;
      const calm = surface.dataset.surface === "calm";
      const lightX = still ? 0.5 : x;
      const lightY = still ? 0.62 : y;
      const pulse = still || calm ? 0 : boost;
      const gain = (calm ? 0.5 : 0.85) * 0.9 * lightGainNearText(lightX, lightY);
      if (renderer) renderer.draw(lightX, lightY, pulse, gain, measureShade());
      else {
        // Only write when the rounded value changes: every write to <html> restyles the whole page.
        const nextX = `${(lightX * 100).toFixed(1)}%`;
        const nextY = `${((1 - lightY) * 100).toFixed(1)}%`;
        // A percentage: the CSS fallback mixes bone into transparent by this amount (base.css).
        const nextGlow = `${(10 * gain * (1 + pulse * 0.6)).toFixed(1)}%`;
        if (nextX !== fallbackX) root.style.setProperty("--mx", (fallbackX = nextX));
        if (nextY !== fallbackY) root.style.setProperty("--my", (fallbackY = nextY));
        if (nextGlow !== fallbackGlow) surface.style.setProperty("--carbon-glow", (fallbackGlow = nextGlow));
      }
    }

    function resize() {
      if (renderer) {
        const dpr = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.5 : 1.75);
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
        scale = canvas.width / Math.max(1, canvas.clientWidth);
        renderer.resize(canvas.width, canvas.height, (coarse.matches ? 7 : 8.5) * dpr, SHADE_FEATHER * dpr);
      }
      if (!document.hidden) draw();
    }

    function tick(now: number) {
      frame = 0;
      if (document.hidden || motion.matches) return;
      const elapsed = previous ? Math.min(34, now - previous) : 16.7;
      previous = now;
      if (surface.dataset.surface !== "calm" && now - lastInput > 2600) {
        targetX = 0.5 + 0.30 * Math.cos(now / 4300);
        targetY = 0.62 + 0.18 * Math.sin(now / 5900);
      }
      const ease = 1 - Math.pow(0.915, elapsed / 16.7);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      boost *= Math.pow(0.94, elapsed / 16.7);
      parity = 1 - parity;
      if (!coarse.matches || parity === 0) draw();
      frame = window.requestAnimationFrame(tick);
    }

    function syncAnimation() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (document.hidden) return;
      if (motion.matches) draw();
      else frame = window.requestAnimationFrame(tick);
    }

    function input(clientX: number, clientY: number) {
      if (motion.matches) return;
      targetX = Math.max(0, Math.min(1, clientX / Math.max(1, window.innerWidth)));
      targetY = 1 - Math.max(0, Math.min(1, clientY / Math.max(1, window.innerHeight)));
      lastInput = performance.now();
    }
    function move(event: PointerEvent) { input(event.clientX, event.clientY); }
    function down(event: PointerEvent) {
      if (motion.matches) return;
      move(event);
      boost = 1;
    }
    function touchMove(event: TouchEvent) {
      const point = event.touches[0];
      if (point) input(point.clientX, point.clientY);
    }
    // As in the mock: scrolling moves the light down the page and counts as input.
    function scroll() {
      // A still light still needs to dim as text scrolls behind it.
      if (motion.matches) {
        if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; draw(); });
        return;
      }
      lastInput = performance.now();
      const height = document.body.scrollHeight || 1;
      targetY = Math.max(0.15, Math.min(0.9, 0.7 - (window.scrollY / height) * 0.6));
    }
    function initialize() {
      renderer = gl && createRenderer(gl);
      root.classList.toggle("nogl", !renderer);
      surface.dataset.ready = renderer ? "true" : "false";
      resize();
      syncAnimation();
    }
    function lose(event: Event) {
      event.preventDefault(); // Opt into WebGL context restoration.
      renderer = null;
      root.classList.add("nogl");
      surface.dataset.ready = "false";
      syncAnimation();
    }
    // The calm/full level comes from the route; redraw so a static (reduced-motion) frame picks it up.
    const levelObserver = new MutationObserver(() => { if (!document.hidden) draw(); });
    levelObserver.observe(surface, { attributes: true, attributeFilter: ["data-surface"] });
    function changePointer() {
      resize();
    }

    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", initialize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", syncAnimation);
    motion.addEventListener("change", syncAnimation);
    coarse.addEventListener("change", changePointer);

    const start = window.requestAnimationFrame(() => {
      try {
        gl = canvas.getContext("webgl", { powerPreference: "low-power", antialias: false, alpha: false });
      } catch {
        gl = null;
      }
      initialize();
    });

    return () => {
      window.cancelAnimationFrame(start);
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", initialize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncAnimation);
      motion.removeEventListener("change", syncAnimation);
      coarse.removeEventListener("change", changePointer);
      levelObserver.disconnect();
      renderer?.dispose();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      root.classList.remove("nogl");
      root.style.removeProperty("--mx");
      root.style.removeProperty("--my");
      surface.style.removeProperty("--carbon-glow");
      delete surface.dataset.ready;
    };
  }, []);

  return <div className="carbon-surface" aria-hidden="true" data-surface={calm ? "calm" : "full"}>
    <canvas ref={canvasRef} />
  </div>;
}
