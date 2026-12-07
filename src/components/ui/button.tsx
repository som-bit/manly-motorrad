import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-[var(--radius)] px-4 py-2.5 text-center text-sm font-semibold uppercase leading-snug tracking-[.14em] [overflow-wrap:anywhere] button-motion focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-[.55] motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "brass-action",
        outline: "border border-[color:var(--input)] bg-transparent text-[color:var(--foreground)] hover:border-[color:var(--brass)] hover:bg-[color:rgb(201_162_77_/_.08)]",
        ghost: "bg-transparent text-[color:var(--foreground)] hover:text-[color:var(--brass)]",
        destructive: "border border-[color:var(--error-border)] bg-[var(--destructive)] text-[color:var(--destructive-foreground)] hover:bg-[var(--error-hover)]",
      },
      size: {
        default: "min-w-24",
        sm: "px-3 text-xs",
        lg: "min-h-12 px-6",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentPropsWithRef<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      {...props}
      {...(!asChild && { type: type ?? "button" })}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
    />
  );
}
