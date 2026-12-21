import Link from "next/link";
import { HomeMedia } from "@/features/home/home-media";
import { productPrice, type CatalogProduct } from "@/lib/catalog";
import styles from "@/features/home/rider-home.module.css";

/**
 * "Shop by part": published products, featured first. The first is large (two thirds), two stack
 * beside it, the rest sit in a row below. Each shows the owner's cover photo or "Image here".
 */
export function HomeParts({ title, products }: { title: string; products: CatalogProduct[] }) {
  return (
    <ul className={styles.partGrid} data-count={products.length} aria-label={title}>
      {products.map((product, index) => {
        const cover = product.photos[0];
        return (
          <li key={product.slug} className={index === 0 ? styles.partLead : styles.partSmall}>
            <Link href={`/products/${product.slug}`} className={styles.partLink}>
              <HomeMedia image={cover ? { src: cover.thumb ?? cover.src, alt: cover.alt } : null}
                sizes={index === 0 ? "(min-width: 900px) 800px, 100vw" : "(min-width: 900px) 400px, 40vw"} className={styles.partMedia} />
              <span className={styles.partText}>
                <span className={styles.partLabel} data-carbon-text>{product.name} <span aria-hidden="true">→</span></span>
                <span className={styles.partNote} data-carbon-text>{productPrice(product)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
