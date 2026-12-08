"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/auth-client";
import { ownerFeedback, ownerRequest, parseStockUpdate } from "@/lib/owner-api";
import { parseProductEnvelope, type OwnerProduct } from "@/lib/owner-products";

const stateLabels: Record<OwnerProduct["state"], string> = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived" };

/** Price, shelf stock and publication: each has its own guarded endpoint. */
export function OwnerProductCommerce({ product, onChange }: { product: OwnerProduct; onChange: (product: OwnerProduct) => void }) {
  const [price, setPrice] = useState(product.price == null ? "" : String(product.price));
  const [stock, setStock] = useState(String(product.stock));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  const [status, setStatus] = useState("");
  const published = product.state === "published";

  async function send(key: string, operation: string, path: string, body: object, done: string, after?: (saved: OwnerProduct) => void) {
    if (busy) return;
    setBusy(key);
    setError(null);
    setStatus("");
    try {
      const signal = AbortSignal.timeout(15000);
      const url = `/api/owner/products/${product.id}`;
      // Price and stock answer with a short stock record; re-read the product so later edits carry its new updatedAt.
      let saved: OwnerProduct;
      if (path === "/publication") saved = await ownerRequest(operation, url + path, parseProductEnvelope, signal, body);
      else {
        await ownerRequest(operation, url + path, parseStockUpdate, signal, body);
        saved = await ownerRequest("owner.products.detail", url, parseProductEnvelope, signal);
      }
      onChange(saved);
      after?.(saved);
      setStatus(done);
    } catch (caught) {
      setError(caught instanceof AuthError && (caught.status === 400 || caught.status === 409) ? caught
        : ownerFeedback(caught, "We couldn’t save that change. Try again."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="owner-panel" aria-labelledby="sale-heading">
      <h2 id="sale-heading">Price, stock and publishing</h2>
      <p className="owner-state">Status: <strong>{stateLabels[product.state]}</strong>
        {published && product.slug && <> · <Link href={`/products/${product.slug}`}>View as customer <span aria-hidden="true">↗</span></Link></>}</p>
      <ApiFeedback error={error} focus />
      <div className="owner-inline-form">
        <label htmlFor="price">Price in INR <span className="field-optional">Blank shows “Price on request”</span>
          <input id="price" type="number" min="0" max="9999999999.99" step="0.01" value={price} onChange={(event) => setPrice(event.currentTarget.value)} />
        </label>
        <Button type="button" variant="outline" disabled={busy !== null || !price.trim() || Number(price) === product.price}
          onClick={() => { void send("price", "owner.products.price", "/price", { amount: Number(price), expectedAmount: product.price }, "Price saved."); }}>
          {busy === "price" ? "Saving…" : "Save price"}
        </Button>
      </div>
      <div className="owner-inline-form">
        <label htmlFor="stock">Shelf stock <span className="field-optional">Customers don’t see this number</span>
          <input id="stock" type="number" min="0" max="100000" step="1" value={stock} onChange={(event) => setStock(event.currentTarget.value)} />
        </label>
        <Button type="button" variant="outline" disabled={busy !== null || !/^\d+$/.test(stock.trim()) || Number(stock) === product.stock}
          onClick={() => { void send("stock", "owner.stock", "/stock", { stock: Number(stock), expectedStock: product.stock }, "Stock saved.", (saved) => setStock(String(saved.stock))); }}>
          {busy === "stock" ? "Saving…" : "Save stock"}
        </Button>
      </div>
      {product.state !== "archived" && <Button type="button" variant={published ? "outline" : "default"} disabled={busy !== null}
        onClick={() => { void send("publication", "owner.products.publication", "/publication", { state: published ? "unpublished" : "published" },
          published ? "Unpublished: the part has left the catalogue." : "Published: the part is in the catalogue."); }}>
        {busy === "publication" ? "Saving…" : published ? "Unpublish" : "Publish to catalogue"}
      </Button>}
      <p className="field-help" role="status" aria-live="polite">{status}</p>
    </section>
  );
}
