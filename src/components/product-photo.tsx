"use client";

import Image from "next/image";
import { useState } from "react";
import type { ProductPhoto as Photo } from "@/lib/catalog";

export function ProductPhoto({ photo, width, height, className, priority = false }: { photo: Photo; width: number; height: number; className?: string; priority?: boolean }) {
  const [failedSource, setFailedSource] = useState<string>();
  if (failedSource === photo.src) return <div className={`photo-unavailable ${className ?? ""}`} role="img" aria-label={`${photo.alt} — photo unavailable`}>Photo unavailable</div>;
  return <Image src={photo.src} alt={photo.alt} width={width} height={height} className={className} priority={priority} unoptimized onError={() => setFailedSource(photo.src)} />;
}
