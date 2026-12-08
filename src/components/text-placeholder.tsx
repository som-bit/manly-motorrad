import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Stand-in for text the owner has not written yet ("Product details", "Specs coming soon").
 * `lines` reserves roughly the height of the real copy so the layout holds when it is filled in.
 */
export function TextPlaceholder({ label, lines = 1, className }: { label: string; lines?: number; className?: string }) {
  return (
    <p className={cn("text-placeholder", className)} style={{ "--placeholder-lines": lines } as CSSProperties}>
      {label}
    </p>
  );
}
