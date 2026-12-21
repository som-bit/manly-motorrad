"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ImagePlaceholder } from "@/components/content-placeholder";
import type { ProductPhoto as Photo } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const imageTimeoutMs = 15_000;

/**
 * A product photo. `thumb` (grids, cards, small tiles) asks for the 600 px version; the product page
 * uses the full photo. Only an above-the-fold photo sets `priority`; every other one loads lazily.
 * While it loads the frame shows a pulsing skeleton; if it fails, the "Image here" tile takes its place.
 */
export function ProductPhoto({ photo, width, height, className, priority = false, thumb = false, sizes }: {
  photo: Photo; width: number; height: number; className?: string; priority?: boolean; thumb?: boolean; sizes?: string;
}) {
  const src = thumb ? photo.thumb ?? photo.src : photo.src;
  const [failedSource, setFailedSource] = useState<string>();
  const [loadedSource, setLoadedSource] = useState<string>();
  // A photo that has not loaded after this long counts as failed, so a slow host never leaves a skeleton hanging.
  useEffect(() => {
    if (loadedSource === src) return;
    const timer = window.setTimeout(() => setFailedSource(src), imageTimeoutMs);
    return () => window.clearTimeout(timer);
  }, [src, loadedSource]);
  if (failedSource === src) return <ImagePlaceholder className={cn("photo-fallback", className)} />;
  return <Image src={src} alt={photo.alt} width={width} height={height} sizes={sizes}
    className={cn(className, loadedSource !== src && "photo-loading")}
    loading={priority ? "eager" : "lazy"} preload={priority} fetchPriority={priority ? "high" : "auto"} decoding="async" unoptimized
    onLoad={() => setLoadedSource(src)} onError={() => setFailedSource(src)} />;
}
