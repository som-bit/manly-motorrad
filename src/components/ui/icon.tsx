import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

/** Lucide icons at the two system sizes: sm (16px) for inline text, md (20px) for controls. */
export function Icon({ icon: Glyph, size = "sm", className, label, ...props }: Omit<LucideProps, "size"> & { icon: LucideIcon; size?: "sm" | "md"; label?: string }) {
  return (
    <Glyph
      {...props}
      className={cn(size === "sm" ? "icon-sm" : "icon-md", className)}
      strokeWidth={1.5}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}
