import Image from "next/image";
import { ImagePlaceholder } from "@/components/content-placeholder";
import type { SiteImage } from "@/data/site-content";
import { cn } from "@/lib/utils";
import styles from "@/features/home/rider-home.module.css";

/**
 * A home-page image frame: the owner's photo, or an "Image here" placeholder in the same box.
 * `data-clip-reveal` opts it into the clip-path reveal (clip-reveal.tsx). Captions belong outside
 * this frame so text never animates.
 */
export function HomeMedia({ image, sizes, className }: { image: SiteImage; sizes: string; className?: string }) {
  return (
    <div className={cn(styles.media, className)} data-clip-reveal={image ? "" : undefined}>
      {image
        ? <Image src={image.src} alt={image.alt} fill sizes={sizes} className={styles.mediaImage} unoptimized={!image.optimize} />
        : <ImagePlaceholder className={styles.mediaImage} />}
    </div>
  );
}
