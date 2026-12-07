import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Field({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} data-slot="field" className={cn("grid min-w-0 gap-2", className)} />;
}

export function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return <label {...props} data-slot="field-label" className={cn("text-[13px] font-medium tracking-[.04em] text-[color:var(--foreground)]", className)} />;
}

export function FieldMessage({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} data-slot="field-message" className={cn("text-sm text-[color:var(--error-text)]", className)} />;
}
