"use client";

import { useEffect } from "react";

// Opens `[data-clip-reveal]` image frames from an inset clip to full size the first time each one
// scrolls into view, once only (styles in rider-home.module.css). Only frames still below the fold
// are clipped, so nothing on screen at load flashes. A fixed 900ms, play-once reveal cannot be
// expressed with a scroll-linked CSS timeline (it scrubs and reverses), so IntersectionObserver
// drives it. With reduced motion, or without IntersectionObserver, every frame stays fully open.
export function ClipReveal() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-clip-reveal]:not([data-clip-reveal='open'])"))
      .filter((frame) => frame.getBoundingClientRect().top > window.innerHeight);
    if (!pending.length) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.clipReveal = "open";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -10% 0px" });
    for (const frame of pending) {
      frame.dataset.clipReveal = "pending";
      observer.observe(frame);
    }
    return () => {
      observer.disconnect();
      // Back to neutral (unclipped, not yet revealed) so a remount can observe it again.
      for (const frame of pending) if (frame.dataset.clipReveal === "pending") frame.dataset.clipReveal = "";
    };
  }, []);

  return null;
}
