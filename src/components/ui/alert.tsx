import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("grid gap-2 rounded-[var(--radius)] border p-5 text-sm", {
  variants: {
    variant: {
      default: "border-[color:var(--glass-border)] bg-[var(--glass)] text-[color:var(--card-foreground)] shadow-[var(--shadow-deep)] backdrop-blur-[18px]",
      destructive: "border-l-[3px] border-[color:var(--error-border)] bg-[var(--destructive)] text-[color:var(--destructive-foreground)]",
      warning: "border-l-[3px] border-[color:var(--warning-border)] bg-[var(--warning-surface)] text-[color:var(--warning-text)]",
      success: "border-l-[3px] border-[color:var(--success-border)] bg-[var(--success-surface)] text-[color:var(--success-text)]",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Alert({ className, variant, ...props }: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div role="alert" {...props} data-slot="alert" className={cn(alertVariants({ variant }), className)} />;
}
