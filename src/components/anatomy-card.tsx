"use client";

import Link from "next/link";
import type { Ref } from "react";
import { StaticBike } from "@/components/anatomy-sprite";
import { CartAction } from "@/components/product-actions";
import { PhotoCredit } from "@/components/photo-credit";
import { ProductPhoto } from "@/components/product-photo";
import { Badge } from "@/components/ui/badge";
import { fitsBike, needsConfirmation, type AnatomyProduct, type BikeOption, type Hotspot } from "@/lib/anatomy";
import styles from "@/app/rider-home.module.css";

function fitmentLine(product: AnatomyProduct, bike: BikeOption | null) {
  const { entries, status } = product.fitment;
  if (status !== "known" || !entries.length) return "Fitment not listed · confirm with Manly Motorrad before ordering";
  const shown = bike ? entries.filter((entry) => entry.model === bike.value) : entries;
  const names = Array.from(new Set(shown.map((entry) => {
    const years = entry.years?.length ? ` ${entry.years.join(", ")}` : "";
    return entry.modelName + years;
  })));
  const confirm = needsConfirmation(product, bike?.value) ? " · confirm year and variant" : "";
  return `Listed fitment: ${names.join(" / ")}${confirm}`;
}

export const cardId = (slug: string) => `anatomy-${slug}`;

export function AnatomyCard({ product, spot, number, bike, active, preview, itemRef }: {
  product: AnatomyProduct;
  spot: Hotspot;
  number: string;
  bike: BikeOption | null;
  active: boolean;
  preview: boolean;
  itemRef: Ref<HTMLLIElement>;
}) {
  const titleId = `${cardId(product.slug)}-title`;
  const fits = bike !== null && fitsBike(product, bike.value);
  return (
    <li ref={itemRef} className={styles.anatomyItem} data-active={active || undefined} data-preview={preview || undefined}>
      <article id={cardId(product.slug)} className={`card ${styles.anatomyCard}`} tabIndex={-1} aria-labelledby={titleId}>
        <div className={styles.miniBike}>
          <StaticBike states={{ [spot.id]: "active" }} fallback="chassis" />
        </div>
        <div className={styles.cardBody}>
          <div className={styles.cardMedia}>
            {product.photo
              ? <ProductPhoto photo={product.photo} width={240} height={240} className={styles.cardPhoto} />
              : <span className={styles.cardNoPhoto}>Photo unavailable</span>}
          </div>
          <div className={styles.cardInfo}>
            <p className={styles.spotLabel}><span className={styles.spotNumber} aria-hidden="true">{number}</span>{spot.label}</p>
            <h3 id={titleId}>{product.name}</h3>
            {fits && <Badge tone="success">Fits your {bike.name}</Badge>}
            <p className="price">{product.price}</p>
            <p className={styles.cardMeta}>{fitmentLine(product, bike)}</p>
            <p className={styles.cardMeta}>{product.availability} · {product.leadTime ? `lead time ${product.leadTime}` : "lead time not listed"}</p>
          </div>
        </div>
        <div className={styles.cardActions}>
          <CartAction slug={product.slug} next="/" canAddToCart={product.canAddToCart} compact />
          <Link className="link-caps" href={`/products/${product.slug}`} aria-describedby={titleId}>View part</Link>
        </div>
        {product.photo && <PhotoCredit photo={product.photo} className={styles.cardCredit} />}
      </article>
    </li>
  );
}
