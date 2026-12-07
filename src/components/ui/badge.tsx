import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "brass" | "muted";

/** The one badge/pill set. Tones map to the semantic status colours. */
export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return <span {...props} data-slot="badge" data-tone={tone} className={cn("badge", className)} />;
}
