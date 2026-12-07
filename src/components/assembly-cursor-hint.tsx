"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import styles from "@/app/rider-home.module.css";

type Zone = "build" | "shop" | null;

/**
 * A tiny label that follows a fine pointer: "scroll here to build" over the assembly zone,
 * "scroll to shop" over the browse band. Decorative only; one transform write per frame.
 */
export function AssemblyCursorHint({ build, shop, complete }: {
  build: RefObject<HTMLElement | null>;
  shop: RefObject<HTMLElement | null>;
  complete: boolean;
}) {
  const label = useRef<HTMLSpanElement>(null);
  const [zone, setZone] = useState<Zone>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const place = () => {
      frame = 0;
      if (label.current) label.current.style.transform = `translate3d(${x + 16}px, ${y + 18}px, 0)`;
    };
    const enter = (next: Zone) => () => setZone(next);
    const leave = () => setZone(null);
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(place);
    };
    const targets: [HTMLElement | null, Zone][] = [[build.current, "build"], [shop.current, "shop"]];
    const handlers = targets.map(([element, name]) => {
      const onEnter = enter(name);
      element?.addEventListener("pointerenter", onEnter);
      element?.addEventListener("pointerleave", leave);
      element?.addEventListener("pointermove", move, { passive: true });
      return () => {
        element?.removeEventListener("pointerenter", onEnter);
        element?.removeEventListener("pointerleave", leave);
        element?.removeEventListener("pointermove", move);
      };
    });
    return () => { cancelAnimationFrame(frame); handlers.forEach((off) => off()); };
  }, [build, shop]);

  const text = zone === "build" ? (complete ? "built" : "scroll here to build") : zone === "shop" ? "scroll to shop" : "";
  return (
    <span ref={label} className={styles.cursorHint} data-zone={zone ?? undefined} aria-hidden="true">
      {zone === "shop" && <span className={styles.cursorArrow}>↓</span>}{text}
    </span>
  );
}
