import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const TONE = { default: undefined, destructive: "danger", warning: "warning", success: "success" } as const;

export function Alert({ className, variant = "default", ...props }: ComponentProps<"div"> & { variant?: keyof typeof TONE }) {
  return <div role="alert" {...props} data-slot="alert" data-tone={TONE[variant]} className={cn("alert", className)} />;
}
