"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Shader and constants match the reference mock (~/Projects/manly-prompts/mock.html) exactly.
// Softened from the mock: uGain (0.85 storefront, 0.5 workshop), a soft shoulder that rolls off
// the hottest highlights, a warmer highlight tint and a gentler click pulse. Easier on the eyes behind text.
const vertexSource = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const fragmentSource = `
  precision highp float;
  uniform vec2 uRes;
  uniform vec2 uLight;
  uniform float uBoost;
  uniform float uCell;
  uniform float uGain;
  const float PI = 3.14159265;
  void main() {
    vec2 fc = gl_FragCoord.xy;
    vec2 uv = fc / uRes.y;
    vec2 lp = vec2(uLight.x * uRes.x / uRes.y, uLight.y);
    vec2 q = fc / uCell;
    vec2 r = vec2(q.x + q.y, q.y - q.x) * 0.70710678;
    vec2 c = floor(r);
    vec2 f = fract(r);
    float wt = step(mod(c.x - c.y, 4.0), 1.5);
    float sx = PI * cos(PI * f.x);
    float sy = PI * cos(PI * f.y);
    vec2 g = mix(vec2(0.0, sy), vec2(sx, 0.0), wt);
    float prof = mix(sin(PI * f.y), sin(PI * f.x), wt);
    vec3 n = normalize(vec3(-g * 0.5, 1.0));
    vec3 T = mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), wt);
    vec3 Lv = normalize(vec3(lp - uv, 0.42));
    vec3 L = vec3((Lv.x + Lv.y) * 0.70710678, (Lv.y - Lv.x) * 0.70710678, Lv.z);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float tH = dot(T, H);
    float aniso = pow(sqrt(max(1.0 - tH * tH, 0.0)), 22.0);
    float nh = max(dot(n, H), 0.0);
    float spec = aniso * pow(nh, 8.0);
    float coat = pow(max(H.z, 0.0), 160.0);
    float d = length(lp - uv);
    float att = 1.0 / (1.0 + d * d * 6.0);
    float lit = (spec * 1.5 + coat * 0.9 + max(dot(n, L), 0.0) * 0.05) * att * (1.0 + uBoost * 1.2) * uGain;
    lit = lit / (1.0 + lit * 0.6);
    vec3 col = vec3(0.004) + vec3(0.010) * prof;
    col *= smoothstep(0.02, 0.28, prof) * 0.8 + 0.2;
    col += vec3(1.0, 0.90, 0.75) * lit * (0.35 + 0.65 * prof);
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

  return {
    resize(width: number, height: number, cellSize: number) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(cell, cellSize);
    },
    draw(x: number, y: number, boost: number, intensity: number) {
      gl.uniform2f(light, x, y);
      gl.uniform1f(boostLocation, boost);
      gl.uniform1f(gain, intensity);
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

    function draw() {
      const still = motion.matches;
      const calm = surface.dataset.surface === "calm";
      const lightX = still ? 0.5 : x;
      const lightY = still ? 0.62 : y;
      const pulse = still || calm ? 0 : boost;
      const gain = calm ? 0.5 : 0.85;
      if (renderer) renderer.draw(lightX, lightY, pulse, gain);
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
        renderer.resize(canvas.width, canvas.height, (coarse.matches ? 7 : 8.5) * dpr);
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
      if (motion.matches) return;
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
