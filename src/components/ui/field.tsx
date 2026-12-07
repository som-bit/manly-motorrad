import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Field({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} data-slot="field" className={cn("field", className)} />;
}

export function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return <label {...props} data-slot="field-label" className={cn("field-label", className)} />;
}

export function FieldMessage({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} data-slot="field-message" className={cn("field-error", className)} />;
}
