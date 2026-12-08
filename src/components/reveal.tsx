"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Fades up `[data-reveal]` sections the first time they scroll into view.
// Only elements still below the fold are held back, so nothing already on screen flashes.
// With reduced motion, or without IntersectionObserver, everything stays visible.
// This runs from the layout, so it can mark a streamed page before React hydrates it: every
// `data-reveal` element needs `suppressHydrationWarning` for the `data-revealed` attribute it sets.
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"))
      .filter((element) => element.getBoundingClientRect().top > window.innerHeight);
    if (!pending.length) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.revealed = "true";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const element of pending) {
      element.dataset.revealed = "false";
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
      for (const element of pending) if (element.dataset.revealed === "false") element.dataset.revealed = "true";
    };
  }, [pathname]);

  return null;
}
