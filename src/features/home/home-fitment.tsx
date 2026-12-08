import Link from "next/link";
import styles from "@/features/home/rider-home.module.css";

type Model = { name: string; count: number; href: string };

/** "Fits your bike": a plain list of supported bikes, each a text link to its filtered catalog. */
export function HomeFitment({ models }: { models: Model[] }) {
  return (
    <ul className={styles.bikeList}>
      {models.map((model) => (
        <li key={model.href}>
          <Link href={model.href} className={styles.bikeLink}>
            <span data-carbon-text>{model.name}</span>
            <span className={styles.bikeCount} data-carbon-text>{model.count} {model.count === 1 ? "part" : "parts"} <span aria-hidden="true">→</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
