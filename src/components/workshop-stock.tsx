"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AccessDenied, useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import type { AuthError } from "@/lib/auth-client";
import { formatPaise } from "@/lib/customer-api";
import { hasOwnerConflict, ownerFeedback, ownerRequest, parseStockUpdate, type StockProduct } from "@/lib/owner-api";

export function WorkshopStock({ products, refreshProducts, updateProduct }: {
  products: StockProduct[];
  refreshProducts: (signal: AbortSignal) => Promise<StockProduct[]>;
  updateProduct: (product: StockProduct) => void;
}) {
  const { reload } = useSession();
  const task = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState<StockProduct>();
  const [stock, setStock] = useState("");
  const [resume, setResume] = useState(false);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<"refresh" | "confirm">();
  const [error, setError] = useState<AuthError>();
  const [notice, setNotice] = useState("");
  useEffect(() => () => { task.current?.abort(); task.current = null; }, []);
  const editingId = editing?.id;
  useEffect(() => { if (editingId) heading.current?.focus(); }, [editingId]);

  function handleError(reason: unknown, message: string) {
    const failure = ownerFeedback(reason, message);
    if (failure.status === 401 || failure.status === 403) void reload();
    setError(failure);
  }

  async function refreshStock(id: string, signal: AbortSignal) {
    const latest = await refreshProducts(signal);
    if (signal.aborted) return;
    const product = latest.find((entry) => entry.id === id);
    if (!product) {
      setReview("refresh");
      setNotice("The current stock isn’t available in the low-stock queue. Your draft hasn’t been saved; refresh before trying again.");
      return;
    }
    setEditing(product);
    if (product.availability !== "out_of_stock") setResume(false);
    setReview("confirm");
    setNotice("Stock changed. Review the refreshed available quantity before saving your draft.");
  }

  async function run(action: "save" | "refresh") {
    if (!editing || task.current || (action === "save" && review)) return;
    const parsed = Number(stock);
    if (action === "save" && (!stock.trim() || !Number.isSafeInteger(parsed) || parsed < 0)) return;
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    setError(undefined);
    setNotice("");
    try {
      if (action === "refresh") {
        await refreshStock(editing.id, controller.signal);
      } else {
        const product = await ownerRequest("owner.stock", `/api/owner/products/${editing.id}/stock`, (data) => {
          const result = parseStockUpdate(data);
          if (result.id.toLowerCase() !== editing.id.toLowerCase()) throw new Error("Mismatched product");
          return result;
        }, controller.signal, {
          stock: parsed, expectedStock: editing.stock,
          ...(resume && parsed > 0 && editing.availability === "out_of_stock" && { resumeSales: true }),
        });
        if (controller.signal.aborted) return;
        updateProduct(product);
        setEditing(undefined);
        setNotice(`Stock saved: ${product.stock} available shelf units.`);
        try {
          await refreshProducts(controller.signal);
        } catch (reason) {
          if (!controller.signal.aborted) handleError(reason, "Stock was saved, but the dashboard totals couldn’t be refreshed.");
        }
      }
    } catch (reason) {
      if (controller.signal.aborted) return;
      if (hasOwnerConflict(reason, "stock_changed")) {
        setReview("refresh");
        try {
          await refreshStock(editing.id, controller.signal);
        } catch (refreshError) {
          if (!controller.signal.aborted) handleError(refreshError, "Stock changed and the current value couldn’t be loaded.");
        }
      } else handleError(reason, action === "refresh" ? "We couldn’t refresh current stock." : "We couldn’t save stock. Your draft is still here.");
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setBusy(false);
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run("save");
  }

  if (error?.status === 403) return <AccessDenied />;
  return <div className="owner-stock">
    <p className="field-help">Stock is the available shelf quantity, after existing reservations.</p>
    {products.length ? <ul className="owner-queue">
      {products.map((product) => <li key={product.id}>
        <div><Link className="order-link" href={`/products/${product.slug}`}>{product.name}</Link>
          <p className="field-help">{product.stock} available{product.pricePaise !== null && ` · ${formatPaise(product.pricePaise)}`}</p></div>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => {
          setEditing(product);
          setStock(String(product.stock));
          setResume(false);
          setReview(undefined);
          setError(undefined);
          setNotice("");
        }}>Restock<span className="sr-only"> {product.name}</span></Button>
      </li>)}
    </ul> : <p>No low-stock products in the queue.</p>}
    <p role="status">{notice}</p>
    <ApiFeedback error={error} next="/admin" />
    {editing && <form className="customer-form owner-edit-form" onSubmit={submit} aria-label={`Restock ${editing.name}`}>
      <h3 tabIndex={-1} ref={heading}>Restock {editing.name}</h3>
      <p>Current available shelf quantity: <strong>{review === "refresh" ? "Not yet confirmed" : editing.stock}</strong></p>
      {review === "refresh" && <div><Button variant="outline" disabled={busy} onClick={() => { void run("refresh"); }}>Refresh current stock</Button></div>}
      {review === "confirm" && <div><Button variant="outline" onClick={() => setReview(undefined)}>I reviewed the current stock</Button></div>}
      <fieldset disabled={busy || Boolean(review)}>
        <label>New available shelf quantity<input type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1} required
          value={stock} onChange={(event) => setStock(event.target.value)} /></label>
        {editing.availability === "out_of_stock" && Number(stock) > 0 && <label className="owner-check">
          <input type="checkbox" checked={resume} onChange={(event) => setResume(event.target.checked)} />
          Reopen sales if this product is manually held
        </label>}
        <div><Button type="submit">{busy ? "Saving…" : "Save stock"}</Button></div>
      </fieldset>
      <div><Button variant="ghost" disabled={busy} onClick={() => { setEditing(undefined); setError(undefined); }}>Close restock form</Button></div>
    </form>}
  </div>;
}
