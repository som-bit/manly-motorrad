import { cn } from "@/lib/utils";

/**
 * Stand-in for an image the owner has not uploaded yet: a carbon tile with "Image here" in bone.
 * It fills its parent's box, so the parent must hold the real image's size (aspect ratio or height)
 * and nothing shifts when the photo arrives.
 */
export function ImagePlaceholder({ className, label = "Image here" }: { className?: string; label?: string }) {
  return (
    <div className={cn("image-placeholder", className)} role="img" aria-label={`${label}: photo not added yet`}>
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
