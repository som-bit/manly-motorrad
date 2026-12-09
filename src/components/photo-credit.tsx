import type { ProductPhoto } from "@/lib/catalog";

export function PhotoCredit({ photo, className }: { photo: ProductPhoto; className?: string }) {
  return photo.credit.url ? <a className={className} href={photo.credit.url} target="_blank" rel="noreferrer">Photo: {photo.credit.name} ↗</a> : <span className={className}>Photo: {photo.credit.name}</span>;
}
