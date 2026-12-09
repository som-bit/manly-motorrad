import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

/** Native select. The wrapper draws the brass chevron (components.css), so no gradient image is needed. */
export function NativeSelect({ className, ...props }: ComponentPropsWithRef<"select">) {
  return (
    <span data-slot="native-select-wrapper">
      <select {...props} data-slot="native-select" className={cn("select", className)} />
    </span>
  );
}
