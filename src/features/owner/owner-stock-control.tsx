"use client";

import { useState, type FormEvent } from "react";
import { ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { useOwnerAction } from "@/features/owner/use-owner-action";
import { hasOwnerConflict, ownerRequest } from "@/lib/api/owner";
import { parseProductEnvelope, parseSavedStock, refreshStorefront, type OwnerProduct } from "@/lib/api/owner-products";

/** Restock one product from the products list. The backend refuses the save if stock changed since it was read. */
export function OwnerStockControl({ productId, name, stock, availability }: {
  productId: string; name: string; stock: number; availability: OwnerProduct["availability"];
}) {
  const [saved, setSaved] = useState({ stock, availability });
  const [draft, setDraft] = useState(String(stock));
  const [resume, setResume] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const { busy, error, run, clear } = useOwnerAction("We couldn’t save stock. Try again.");
  const url = `/api/owner/products/${productId}`;
  const canResume = saved.availability === "out_of_stock" && Number(draft) > 0;
  const changed = hasOwnerConflict(error, "stock_changed");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    const result = await run("owner.stock", `${url}/stock`, "PATCH",
      { stock: Number(draft), expectedStock: saved.stock, ...(resume && canResume && { resumeSales: true }) }, parseSavedStock);
    if (!result) return;
    setSaved(result);
    setDraft(String(result.stock));
    setResume(false);
    setNotice(`Stock saved: ${result.stock} in stock.`);
    void refreshStorefront();
  }

  async function loadCurrent() {
    setLoading(true);
    try {
      const latest = await ownerRequest("owner.products.detail", url, parseProductEnvelope, AbortSignal.timeout(10000));
      setSaved(latest);
      clear();
      setNotice(`Current stock is ${latest.stock}. Check your number, then save again.`);
    } catch {
      setNotice("We couldn’t load the current stock. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-2 pb-3">
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { void submit(event); }} aria-busy={busy}>
        <label className="field-label grid gap-1">
          <span>Stock<span className="sr-only"> for {name}</span></span>
          <input className="input" type="number" min={0} max={100000} step={1} inputMode="numeric" required disabled={busy || loading}
            value={draft} onChange={(event) => { setDraft(event.target.value); setNotice(""); }} />
        </label>
        <Button type="submit" variant="outline" disabled={busy || loading}>
          {busy ? "Saving…" : "Save stock"}<span className="sr-only"> for {name}</span>
        </Button>
        {canResume && <label className="owner-check">
          <input type="checkbox" checked={resume} onChange={(event) => setResume(event.target.checked)} />
          Reopen sales if this product is manually held
        </label>}
      </form>
      <p className="field-help" role="status">{notice}</p>
      <ApiFeedback error={error} next="/admin/products" />
      {changed && <div><Button variant="outline" size="sm" disabled={loading} onClick={() => { void loadCurrent(); }}>
        {loading ? "Loading…" : "Load current stock"}
      </Button></div>}
    </div>
  );
}
