import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, ...props }: ComponentPropsWithRef<"select">) {
  return (
    <select
      {...props}
      data-slot="native-select"
      className={cn("h-12 w-full min-w-0 rounded-[var(--radius)] border border-[color:var(--input)] bg-[var(--field-fill)] px-3 pr-6 text-base text-[color:var(--foreground)] [color-scheme:dark] hover:border-[color:var(--brass)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brass)] disabled:opacity-60 md:text-sm", className)}
    />
  );
}
