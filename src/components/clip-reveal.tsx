"use client";

import { useEffect } from "react";

const visibleThreshold = 0.3;

// Wait until enough of the photo is visible for the expansion to be seen. Photos already well
// inside the viewport on load stay open, including when the browser restores a scroll position.
export function ClipReveal() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-clip-reveal]:not([data-clip-reveal='open'])"))
      .filter((frame) => {
        const { top, height } = frame.getBoundingClientRect();
        return top >= 0 && top + height * visibleThreshold > window.innerHeight;
      });
    if (!pending.length) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < visibleThreshold) continue;
        (entry.target as HTMLElement).dataset.clipReveal = "open";
        observer.unobserve(entry.target);
      }
    }, { threshold: visibleThreshold });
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
