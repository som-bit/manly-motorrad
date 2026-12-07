import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** The one button set. Styling lives in src/styles/components.css (.btn). */
export const buttonVariants = cva("btn", {
  variants: {
    variant: {
      default: "btn-primary",
      primary: "btn-primary",
      outline: "btn-secondary",
      secondary: "btn-secondary",
      ghost: "btn-ghost",
      destructive: "btn-danger",
    },
    size: {
      default: "",
      sm: "btn-sm",
      lg: "btn-lg",
      icon: "btn-icon",
    },
    block: { true: "btn-block", false: "" },
  },
  defaultVariants: { variant: "default", size: "default", block: false },
});

type ButtonProps = React.ComponentPropsWithRef<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, block, asChild = false, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      {...props}
      {...(!asChild && { type: type ?? "button" })}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
    />
  );
}
