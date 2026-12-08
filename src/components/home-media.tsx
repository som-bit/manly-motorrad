import Image from "next/image";
import { ShotPlaceholder } from "@/components/shot-placeholder";
import type { HomeMediaSource } from "@/lib/home-content";
import { cn } from "@/lib/utils";
import styles from "@/app/rider-home.module.css";

/**
 * A home-page image frame: a credited photo, or a labelled placeholder until the shot exists.
 * `data-clip-reveal` opts it into the clip-path reveal (clip-reveal.tsx). Captions and credits
 * belong outside this frame so text never animates.
 */
export function HomeMedia({ source, sizes, className }: { source: HomeMediaSource; sizes: string; className?: string }) {
  return (
    <div className={cn(styles.media, className)} data-clip-reveal="">
      {source.photo
        ? <Image src={source.photo.src} alt={source.photo.alt} fill sizes={sizes} className={styles.mediaImage} />
        : <ShotPlaceholder shot={source.shot} className={styles.mediaImage} />}
    </div>
  );
}
