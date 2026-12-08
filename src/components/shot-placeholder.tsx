import { cn } from "@/lib/utils";

/** Grey stand-in for a photo not yet taken, named after its shot (e.g. "SHOT 01: weave macro"). */
export function ShotPlaceholder({ shot, className }: { shot: string; className?: string }) {
  return (
    <div className={cn("shot-placeholder", className)} role="img" aria-label={`Photo to come: ${shot}`}>
      <span aria-hidden="true">{shot}</span>
    </div>
  );
}
