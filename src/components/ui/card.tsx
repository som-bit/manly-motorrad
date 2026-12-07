import type { ComponentPropsWithRef, ElementType } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** The one card: same radius, padding, hairline, shadow and hover everywhere (src/styles/components.css). */
export const cardVariants = cva("card", {
  variants: {
    variant: {
      panel: "",
      product: "card-product",
      stat: "card-stat",
      row: "card-row",
    },
    interactive: { true: "card-interactive", false: "" },
  },
  defaultVariants: { variant: "panel", interactive: false },
});

type CardProps<T extends ElementType> = { as?: T } & VariantProps<typeof cardVariants> & Omit<ComponentPropsWithRef<T>, "as">;

export function Card<T extends ElementType = "div">({ as, variant, interactive, className, ...props }: CardProps<T>) {
  const Component: ElementType = as ?? "div";
  return <Component {...props} data-slot="card" className={cn(cardVariants({ variant, interactive }), className)} />;
}
