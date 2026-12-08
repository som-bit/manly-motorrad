import { TextPlaceholder } from "@/components/text-placeholder";
import { productSpecRows, type ProductSpecs as Specs } from "@/lib/catalog";

/** Weave, finish and weight as the owner entered them; a same-height placeholder until then. */
export function ProductSpecs({ specs }: { specs: Specs | null | undefined }) {
  const rows = productSpecRows(specs);
  return (
    <section className="detail-fitment product-spec-list" aria-labelledby="specs-heading">
      <h2 id="specs-heading">Specs</h2>
      {rows.length ? (
        <dl>{rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
      ) : <TextPlaceholder label="Specs coming soon" lines={3} />}
    </section>
  );
}
