"use client";

import { useState } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { productSpecRows } from "@/lib/catalog";
import { ownerFeedback, ownerRequest } from "@/lib/api/owner";
import { publishChecklist, type FieldErrors } from "@/lib/owner-product-form";
import { formatYears, parseProductEnvelope, type OwnerProduct } from "@/lib/api/owner-products";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

/** Step 5: everything at a glance, what's still missing, "Featured on home", then publish. */
export function OwnerStepReview({ product, onSaved, onGoTo }: {
  product: OwnerProduct;
  onSaved: (product: OwnerProduct, message: string) => void;
  onGoTo: (step: number) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  // null = not edited, so the field follows the saved rank (featuring sets it to 1).
  const [rankDraft, setRank] = useState<string | null>(null);
  const [rankError, setRankError] = useState<string | null>(null);
  const rank = rankDraft ?? (product.featuredRank == null ? "" : String(product.featuredRank));
  const rankErrors: FieldErrors = rankError ? { featuredRank: rankError } : {};
  const [confirmArchive, setConfirmArchive] = useState(false);
  const checklist = publishChecklist(product);
  const missing = checklist.filter((item) => !item.done);
  const published = product.state === "published";
  const archived = product.state === "archived";
  const url = `/api/owner/products/${product.id}`;
  const specs = productSpecRows({ weave: product.weave, finish: product.finish, weightGrams: product.weightGrams });

  async function run(key: string, operation: string, path: string, method: "PATCH" | "DELETE", body: object | undefined, message: string) {
    if (busy) return;
    setBusy(key);
    setError(null);
    setRankError(null);
    try {
      onSaved(await ownerRequest(operation, url + path, parseProductEnvelope, AbortSignal.timeout(15000), body, method), message);
      setRank(null);
    } catch (caught) {
      const rankProblem = key === "rank" && caught instanceof AuthError
        ? caught.fields.find((field) => field.field === "featuredRank") : null;
      if (rankProblem) setRankError(rankProblem.message);
      else setError(caught instanceof AuthError && (caught.status === 400 || caught.status === 409) ? caught : ownerFeedback(caught, "We couldn’t save that change. Try again."));
    } finally {
      setBusy(null);
      setConfirmArchive(false);
    }
  }

  return (
    <div className="owner-step">
      <ApiFeedback error={error} focus />
      <dl className="owner-review">
        <div><dt>Name</dt><dd>{product.name || "—"}</dd></div>
        <div><dt>Category</dt><dd>{product.category || "—"}</dd></div>
        <div><dt>Price</dt><dd>{product.price == null ? "Price on request" : inr.format(product.price)}</dd></div>
        <div><dt>Availability</dt><dd>{product.availability?.replaceAll("_", " ") ?? "—"}{product.availability === "in_stock" && ` · ${product.stock} on the shelf`}</dd></div>
        <div><dt>Lead time</dt><dd>{product.leadTime ? `${product.leadTime.minDays}–${product.leadTime.maxDays} days` : "—"}</dd></div>
        <div><dt>Photos</dt><dd>{product.photos.length} {product.photos[0] && `· cover: “${product.photos[0].alt}”`}</dd></div>
        <div><dt>Fits</dt><dd>{product.fitment.entries.length ? product.fitment.entries.map((entry) => [entry.modelName, formatYears(entry.years), entry.variant].filter(Boolean).join(" ")).join("; ") : "No bikes listed"}</dd></div>
        <div><dt>Specs</dt><dd>{specs.length ? specs.map((row) => `${row.label}: ${row.value}`).join(" · ") : "Specs coming soon"}</dd></div>
      </dl>

      {!archived && <section aria-labelledby="checklist-heading" className="owner-checklist">
        <h3 id="checklist-heading">{missing.length ? `Before publishing (${missing.length} to go)` : "Ready to publish"}</h3>
        <ul>{checklist.map((item) => (
          <li key={item.label} data-done={item.done}>
            <span aria-hidden="true">{item.done ? "✓" : "○"}</span> {item.label}
            {!item.done && <> · <button type="button" className="owner-link-button" onClick={() => onGoTo(item.step)}>add it</button></>}
            <span className="sr-only">{item.done ? " (done)" : " (missing)"}</span>
          </li>
        ))}</ul>
      </section>}

      {!archived && <fieldset className="owner-featured">
        <legend>Home page</legend>
        <label className="owner-check" htmlFor="featured">
          <input id="featured" type="checkbox" checked={product.featured} disabled={busy !== null}
            onChange={(event) => { const featured = event.currentTarget.checked; void run("featured", "owner.products.edit", "", "PATCH",
              { expectedUpdatedAt: product.updatedAt, featured, ...(featured ? { featuredRank: rank.trim() ? Number(rank) : 1 } : {}) },
              featured ? "Featured on the home page." : "No longer featured on the home page."); }} />
          Featured on home <span className="field-optional">Featured parts show first in “Shop by part”</span>
        </label>
        {product.featured && <div className="owner-inline-form">
          <label htmlFor="featuredRank">Order on home <span className="field-optional">Lower numbers show first</span>
            <input id="featuredRank" type="number" min="0" max="10000" step="1" value={rank} {...invalidProps("featuredRank", rankErrors)}
              onChange={(event) => { setRank(event.currentTarget.value); setRankError(null); }} />
            <FieldError id="featuredRank" errors={rankErrors} />
          </label>
          <Button type="button" variant="outline" disabled={busy !== null || (rank.trim() !== "" && Number(rank) === product.featuredRank)}
            onClick={() => {
              if (!/^\d+$/.test(rank.trim()) || Number(rank) > 10000) { setRankError("Enter a whole number from 0 to 10,000."); return; }
              void run("rank", "owner.products.edit", "", "PATCH", { expectedUpdatedAt: product.updatedAt, featuredRank: Number(rank) }, "Home order saved.");
            }}>Save order</Button>
        </div>}
      </fieldset>}

      {!archived && <div className="owner-publish">
        {published
          ? <Button type="button" variant="outline" disabled={busy !== null}
            onClick={() => { void run("publication", "owner.products.publication", "/publication", "PATCH", { state: "unpublished" }, "Unpublished: the part is off the site."); }}>
            {busy === "publication" ? "Saving…" : "Unpublish"}</Button>
          : <Button type="button" disabled={busy !== null || missing.length > 0} aria-describedby="publish-help"
            onClick={() => { void run("publication", "owner.products.publication", "/publication", "PATCH", { state: "published" }, "Published: the part is live on the site."); }}>
            {busy === "publication" ? "Publishing…" : "Publish to the site"}</Button>}
        <p id="publish-help" className="field-help">{published ? "Unpublishing hides the part from the home page, catalog and its page at once."
          : missing.length ? "Publish unlocks when the list above is complete." : "Publishing puts the part in the catalog and opens its own page. The home page shows up to six parts, with featured parts first."}</p>
      </div>}

      {!archived && <div className="owner-archive">
        {confirmArchive ? <>
          <p>Delete this product? It leaves the site, carts and checkout for good; past orders keep their record.</p>
          <Button type="button" variant="destructive" disabled={busy !== null}
            onClick={() => { void run("archive", "owner.products.archive", "", "DELETE", undefined, "Product deleted (archived)."); }}>{busy === "archive" ? "Deleting…" : "Yes, delete it"}</Button>
          <Button type="button" variant="ghost" onClick={() => setConfirmArchive(false)}>Keep it</Button>
        </> : <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => setConfirmArchive(true)}>Delete product</Button>}
      </div>}
      {archived && <p className="field-help">This product is archived: it’s off the site for good and can’t be edited.</p>}
    </div>
  );
}
