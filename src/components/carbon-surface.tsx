"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CARBON_WEAVE_GLSL } from "@/lib/carbon-weave-glsl";

// Shader and constants match the reference mock (~/Projects/manly-prompts/mock.html) exactly.
// Softened from the mock: a lower uGain, a soft shoulder that rolls off
// the hottest highlights, a warmer highlight tint and a gentler click pulse. Easier on the eyes behind text.
// The weave itself lives in lib/carbon-weave-glsl.ts.

/** Headings the light stays off (uShade). Matches the --text-halo selector in components.css. */
const SHADE_SELECTOR = "[data-carbon-shade], .page-head, .shopping-heading, .collection-heading, .product-detail-heading";
const SHADE_SLOTS = 4;
const SHADE_FEATHER = 96;
const TEXT_LIGHT_FEATHER = 80;
const vertexSource = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const fragmentSource = `
  precision highp float;
  uniform vec2 uRes;
  uniform vec2 uLight;
  uniform float uBoost;
  uniform float uCell;
  uniform float uGain;
  uniform float uFeather;
  // Pixel rects (x0, y0, x1, y1; GL origin bottom-left) of headings on screen: the light is kept
  // off them so moving highlights never wash out text. Unused slots sit far off-canvas.
  uniform vec4 uShade[4];
  ${CARBON_WEAVE_GLSL}
  float shadeAt(vec2 fc) {
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 r = uShade[i];
      vec2 outside = max(max(r.xy - fc, fc - r.zw), 0.0);
      s = max(s, 1.0 - smoothstep(0.0, uFeather, length(outside)));
    }
    return 1.0 - 0.85 * s;
  }
  void main() {
    vec2 fc = gl_FragCoord.xy;
    vec2 uv = fc / uRes.y;
    vec2 lp = vec2(uLight.x * uRes.x / uRes.y, uLight.y);
    vec3 col = carbonWeave(fc, uv, lp, uCell, uBoost, uGain, shadeAt(fc));
    vec2 v = fc / uRes - 0.5;
    col *= mix(1.0, 0.45, smoothstep(0.25, 0.85, length(v)));
    gl_FragColor = vec4(pow(col, vec3(0.92)), 1.0);
  }
`;

function createRenderer(gl: WebGLRenderingContext) {
  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (vertex && fragment && program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const buffer = program && gl.getProgramParameter(program, gl.LINK_STATUS) ? gl.createBuffer() : null;
  if (!program || !buffer) {
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "uRes");
  const light = gl.getUniformLocation(program, "uLight");
  const cell = gl.getUniformLocation(program, "uCell");
  const boostLocation = gl.getUniformLocation(program, "uBoost");
  const gain = gl.getUniformLocation(program, "uGain");
  const feather = gl.getUniformLocation(program, "uFeather");
  const shade = gl.getUniformLocation(program, "uShade");

  return {
    resize(width: number, height: number, cellSize: number, featherSize: number) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(cell, cellSize);
      gl.uniform1f(feather, featherSize);
    },
    draw(x: number, y: number, boost: number, intensity: number, shadeRects: Float32Array) {
      gl.uniform2f(light, x, y);
      gl.uniform1f(boostLocation, boost);
      gl.uniform1f(gain, intensity);
      gl.uniform4fv(shade, shadeRects);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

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
