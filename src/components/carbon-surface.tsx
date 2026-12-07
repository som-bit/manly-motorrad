"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const vertexSource = `
  attribute vec2 position;
  void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 resolution;
  uniform vec2 light;
  uniform float cellSize;
  uniform float gain;

  void main() {
    vec2 pixel = gl_FragCoord.xy;
    vec2 tow = vec2(pixel.x + pixel.y, pixel.y - pixel.x) * 0.70710678 / cellSize;
    vec2 cell = floor(tow);
    vec2 local = fract(tow);
    // Two over, two under, staggered by one tow on each row.
    float phase = mod(cell.x - cell.y, 4.0);
    float warp = 1.0 - step(2.0, phase);
    float across = mix(local.y, local.x, warp);
    float along = mix(tow.x, tow.y, warp);
    float crown = sin(3.14159 * across);
    float fibers = 0.5 + 0.5 * cos(25.13274 * across + 0.10 * sin(along * 2.0));
    // Darken the ends where a tow dips beneath the crossing tow, not the middle of each float.
    float first = 1.0 - step(0.5, abs(phase - mix(2.0, 1.0, warp)));
    float last = 1.0 - step(0.5, abs(phase - mix(3.0, 0.0, warp)));
    float overlap = 1.0 - 0.30 * (first * (1.0 - smoothstep(0.0, 0.18, fract(along)))
      + last * smoothstep(0.82, 1.0, fract(along)));
    float edge = smoothstep(0.06, 0.36, crown);
    float graphite = mix(0.011, 0.029 + 0.039 * crown + 0.012 * fibers, edge) * overlap;
    graphite *= mix(0.79, 1.0, warp);

    vec2 offset = (light * resolution - pixel) / resolution.y;
    vec3 incident = normalize(vec3(offset, 0.52));
    vec3 rotated = vec3((incident.x + incident.y) * 0.70710678,
      (incident.y - incident.x) * 0.70710678, incident.z);
    float slope = 0.58 * cos(3.14159 * across);
    vec3 normal = normalize(vec3(mix(vec2(0.0, -slope), vec2(-slope, 0.0), warp), 1.0));
    vec3 halfVector = normalize(rotated + vec3(0.0, 0.0, 1.0));
    vec3 direction = mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), warp);
    float alignment = dot(direction, halfVector);
    float sheen = pow(max(0.0, 1.0 - alignment * alignment), 11.0)
      * pow(max(dot(normal, halfVector), 0.0), 6.0);
    float coat = pow(max(halfVector.z, 0.0), 90.0);
    float falloff = 1.0 / (1.0 + dot(offset, offset) * 8.0);
    float reflection = (0.055 * sheen * edge + 0.021 * coat) * falloff * gain;
    vec2 frame = pixel / resolution - 0.5;
    float vignette = 1.0 - 0.25 * smoothstep(0.18, 0.73, length(frame));
    vec3 color = (vec3(graphite) + vec3(1.0, 0.94, 0.83) * reflection) * vignette;
    gl_FragColor = vec4(min(color, vec3(0.125)), 1.0);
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
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "resolution");
  const light = gl.getUniformLocation(program, "light");
  const cell = gl.getUniformLocation(program, "cellSize");
  const gain = gl.getUniformLocation(program, "gain");

  return {
    resize(width: number, height: number, cellSize: number) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(cell, cellSize);
    },
    draw(x: number, y: number, intensity: number) {
      gl.uniform2f(light, x, y);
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
    let x = 0.5, y = 0.62, targetX = x, targetY = y;
    let boost = 0, scrollNudge = 0, parity = 0;
    let touch = coarse.matches;
    let fallbackX = "", fallbackY = "", fallbackGlow = "";

    function draw() {
      const still = motion.matches;
      const calm = surface.dataset.surface === "calm";
      const lightX = still ? 0.5 : x;
      const lightY = still ? 0.62 : Math.max(0, Math.min(1, y + scrollNudge));
      // Touch-down pulse brightens the light briefly; the shader's output cap keeps text contrast safe.
      const gain = 1.10 * (touch ? 0.27 : 0.64) * (calm ? 0.55 : 1) * (1 + (still || calm ? 0 : boost) * 0.9);
      if (renderer) renderer.draw(lightX, lightY, gain);
      else {
        // Only write when the rounded value changes: every write to <html> restyles the whole page.
        const nextX = `${(lightX * 100).toFixed(1)}%`;
        const nextY = `${((1 - lightY) * 100).toFixed(1)}%`;
        const nextGlow = (0.09 * gain).toFixed(3);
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
      scrollNudge *= Math.pow(0.92, elapsed / 16.7);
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

    function input(clientX: number, clientY: number, isTouch: boolean) {
      if (motion.matches) return;
      touch = isTouch || coarse.matches;
      targetX = Math.max(0, Math.min(1, clientX / Math.max(1, window.innerWidth)));
      targetY = 1 - Math.max(0, Math.min(1, clientY / Math.max(1, window.innerHeight)));
      lastInput = performance.now();
    }
    function move(event: PointerEvent) { input(event.clientX, event.clientY, event.pointerType === "touch"); }
    function down(event: PointerEvent) {
      if (motion.matches) return;
      move(event);
      boost = 1;
    }
    function touchMove(event: TouchEvent) {
      const point = event.touches[0];
      if (point) input(point.clientX, point.clientY, true);
    }
    function scroll() {
      if (!motion.matches) scrollNudge = Math.sin(window.scrollY / 650) * 0.018;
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
      touch = coarse.matches;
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
