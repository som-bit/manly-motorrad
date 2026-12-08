"use client";

import dynamic from "next/dynamic";

/**
 * Loads the hero's WebGL reveal in the browser only, as its own chunk. `ssr: false` must live in a
 * Client Component (Next 16). The server-rendered bike underneath is the first paint, so nothing shifts.
 */
export const CarbonRevealLoader = dynamic(
  () => import("@/components/carbon-reveal").then((loaded) => loaded.CarbonReveal),
  { ssr: false },
);
