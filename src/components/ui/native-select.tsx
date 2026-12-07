import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, ...props }: ComponentPropsWithRef<"select">) {
  return <select {...props} data-slot="native-select" className={cn("select w-full", className)} />;
}
