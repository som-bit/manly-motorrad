"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AssemblyCursorHint } from "@/components/assembly-cursor-hint";
import { DRAG_PX_PER_PART, PART_COUNT, PX_PER_PART, SNAP_DELAY, partFrame, wheelPixels } from "@/lib/assembly";
import styles from "@/app/rider-home.module.css";

const clamp = (value: number) => Math.min(PART_COUNT, Math.max(0, value));

/**
 * The hero assembly game. Over the bike, wheel/trackpad (or a vertical touch drag) fits the next
 * part, and the reverse takes it off. Scrolling is only held while there is a part left to move in
 * that direction; Esc, keyboard scrolling and reduced motion always leave the page scrolling normally.
 */
export function AssemblyGame({ children }: { children: ReactNode }) {
  const zone = useRef<HTMLDivElement>(null);
  const browse = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLParagraphElement>(null);
  const game = useRef({ target: 0, progress: 0, fitted: 0, released: false, direction: 1, frame: 0, snap: 0, last: 0 });
  const api = useRef<{ setTarget: (value: number) => void; release: (value: boolean) => void } | null>(null);
  const [fitted, setFitted] = useState(0);
  const [released, setReleased] = useState(false);
  const complete = fitted === PART_COUNT;

  useEffect(() => {
    const root = zone.current;
    if (!root) return;
    const state = game.current;
    const parts = Array.from(root.querySelectorAll<SVGGElement>("[data-game-part]"));
    const labels = new Map(Array.from(root.querySelectorAll<HTMLElement>("[data-callout]")).map((label) => [label.dataset.callout, label]));
    const bike = root.querySelector<HTMLElement>("[data-assembly-bike]");
    const wheels = Array.from(root.querySelectorAll<SVGGElement>('[data-chassis$="wheel"]'));
    const written = parts.map(() => "");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const paint = () => {
      parts.forEach((part, index) => {
        const { e, d, f } = partFrame(state.progress, index);
        const key = `${e.toFixed(3)}|${d.toFixed(3)}|${f.toFixed(3)}`;
        if (key === written[index]) return;
        written[index] = key;
        part.style.setProperty("--e", e.toFixed(3));
        part.style.setProperty("--d", d.toFixed(3));
        part.style.setProperty("--f", f.toFixed(3));
      });
      const now = Math.floor(state.progress + 0.02);
      if (now === state.fitted) return;
      if (now > state.fitted && !reduced) lock(now - 1);
      state.fitted = now;
      setFitted(now);
    };
    const lock = (index: number) => {
      const part = parts[index];
      const label = labels.get(part?.dataset.gamePart);
      for (const element of [part, label]) {
        if (!element) continue;
        element.removeAttribute("data-flash");
        requestAnimationFrame(() => element.setAttribute("data-flash", ""));
      }
      bike?.animate([{ scale: "1" }, { scale: "1.015" }, { scale: "1" }], { duration: 250, easing: "cubic-bezier(.2,.7,.2,1)" });
      // The bike settles on its wheels: a soft, damped wobble.
      wheels.forEach((wheel, i) => wheel.animate(
        [{ rotate: "0deg" }, { rotate: `${i ? -5 : 5}deg` }, { rotate: `${i ? 3 : -3}deg` }, { rotate: `${i ? -1.2 : 1.2}deg` }, { rotate: "0deg" }],
        { duration: 650, easing: "ease-out" },
      ));
      counter.current?.animate([{ color: "var(--brass)" }, { color: "" }], { duration: 400, easing: "ease-out" });
      if (window.matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(8);
    };
    const tick = (time: number) => {
      const dt = state.last ? Math.min(64, time - state.last) : 16.7;
      state.last = time;
      const gap = state.target - state.progress;
      state.progress = Math.abs(gap) < 0.002 ? state.target : state.progress + gap * (1 - 0.78 ** (dt / 16.7));
      paint();
      state.frame = state.progress === state.target ? 0 : requestAnimationFrame(tick);
      if (!state.frame) state.last = 0;
    };
    const run = () => { if (!state.frame) state.frame = requestAnimationFrame(tick); };
    const setTarget = (value: number) => { state.target = clamp(value); run(); };
    const release = (value: boolean) => { state.released = value; setReleased(value); };
    api.current = { setTarget, release };

    if (reduced) {
      state.target = state.progress = PART_COUNT;
      paint();
      return () => { api.current = null; };
    }

    // Each gesture settles on a whole part in the direction of travel.
    const settle = () => {
      window.clearTimeout(state.snap);
      state.snap = window.setTimeout(() => setTarget(state.direction > 0 ? Math.ceil(state.target - 0.001) : Math.floor(state.target + 0.001)), SNAP_DELAY);
    };
    const move = (delta: number) => {
      state.direction = Math.sign(delta) || state.direction;
      setTarget(state.target + delta);
      settle();
    };
    const holds = (delta: number) => !state.released && (delta > 0 ? state.target < PART_COUNT : state.target > 0);

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const pixels = wheelPixels(event, window.innerHeight);
      if (!pixels || !holds(pixels)) return;
      event.preventDefault();
      move(pixels / PX_PER_PART);
    };
    let touchY: number | null = null;
    const onDown = (event: PointerEvent) => { if (event.pointerType === "touch") touchY = event.clientY; };
    const onMove = (event: PointerEvent) => {
      if (touchY === null || event.pointerType !== "touch") return;
      const delta = (touchY - event.clientY) / DRAG_PX_PER_PART;
      touchY = event.clientY;
      if (holds(delta)) move(delta);
    };
    const onUp = () => { touchY = null; };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") release(true); };

    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    // The idle shimmer only runs while the hero is on screen.
    const visibility = new IntersectionObserver(([entry]) => root.toggleAttribute("data-offscreen", !entry.isIntersecting));
    visibility.observe(root);
    return () => {
      cancelAnimationFrame(state.frame);
      window.clearTimeout(state.snap);
      state.frame = 0;
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      visibility.disconnect();
      api.current = null;
    };
  }, []);

  return (
    <>
      <div className={styles.game}>
        <div ref={zone} className={styles.bikeFrame} data-assembly-zone data-fitted={fitted} data-complete={complete || undefined} data-released={released || undefined}>
          {children}
        </div>
        <div className={styles.gameBar}>
          <p ref={counter} className={styles.counter}>
            <span aria-hidden="true">Parts fitted <b>{fitted}/{PART_COUNT}</b></span>
            <span className="sr-only" aria-live="polite">{`Parts fitted ${fitted} of ${PART_COUNT}`}</span>
          </p>
          {!complete && <button type="button" className={`sr-only ${styles.fitNext}`} onClick={() => api.current?.setTarget(Math.floor(game.current.target) + 1)}>Fit next part</button>}
          {complete && <Link href="/catalog" className={`link-caps ${styles.reward}`}>Built. Now fit yours <span aria-hidden="true">→</span></Link>}
          {fitted > 0 && <button type="button" className={`btn btn-ghost btn-icon btn-sm ${styles.reset}`} aria-label="Take the bike apart"
            onClick={() => { api.current?.release(false); api.current?.setTarget(0); }}>
            <RotateCcw className="icon-sm" aria-hidden="true" strokeWidth={1.5} />
          </button>}
        </div>
      </div>
      <div ref={browse} className={styles.cueBand}>
        <p className={styles.scrollCue}>
          <span className={styles.cueText}>{complete ? "Scroll to shop" : "Scroll to assemble"}</span>
          <span className={styles.touchHint}>{complete ? "" : "Drag the bike to build"}</span>
        </p>
      </div>
      <AssemblyCursorHint build={zone} shop={browse} complete={complete} />
    </>
  );
}
