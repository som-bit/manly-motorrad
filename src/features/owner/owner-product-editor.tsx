"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { OwnerProductPhotos } from "@/features/owner/owner-product-photos";
import { OwnerStepDetails } from "@/features/owner/owner-step-details";
import { OwnerStepReview } from "@/features/owner/owner-step-review";
import { OwnerStepSpecs } from "@/features/owner/owner-step-specs";
import { Button } from "@/components/ui/button";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import { publishChecklist, statusLabel } from "@/lib/owner-product-form";
import { refreshStorefront, type OwnerProduct } from "@/lib/api/owner-products";

const steps = ["Add product", "Details", "Images", "Fitment & specs", "Review & publish"] as const;

/**
 * The owner's product flow: Add product (done on creation) → Details → Images → Fitment & specs →
 * Review & publish. Every step saves on its own; each save refreshes the storefront cache.
 */
export function OwnerProductEditor({ initial }: { initial: OwnerProduct }) {
  const [product, setProduct] = useState(initial);
  const [step, setStep] = useState(initial.state === "published" || initial.state === "archived" ? 4 : 1);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  const archived = product.state === "archived";
  const missing = publishChecklist(product).filter((item) => !item.done).length;

  function saved(next: OwnerProduct, message?: string) {
    setProduct(next);
    void refreshStorefront();
    if (message) setToast({ id: Date.now(), text: message, ...(next.state === "published" && next.slug ? { href: `/products/${next.slug}` } : {}) });
  }

  return (
    <div className="owner-editor">
      <header className="owner-editor-head">
        <h1>{product.name || "Untitled draft"}</h1>
        <span className="owner-status" data-state={statusLabel(product.state).toLowerCase()}>{statusLabel(product.state)}</span>
        {product.state === "published" && product.slug && <Link className="brass-link" href={`/products/${product.slug}`} target="_blank" rel="noopener">View on site <span aria-hidden="true">↗</span></Link>}
      </header>
      <nav aria-label="Product steps">
        <ol className="owner-steps">
          {steps.map((label, index) => (
            <li key={label}>
              {index === 0 ? <span className="owner-step-tab" data-done="true"><span aria-hidden="true">✓</span> {label}</span>
                : <button type="button" className="owner-step-tab" aria-current={step === index ? "step" : undefined} disabled={archived && index < 4}
                  onClick={() => setStep(index)}>
                  <span className="owner-step-number" aria-hidden="true">{index + 1}</span> {label}
                  {index === 4 && missing > 0 && !archived && <span className="owner-step-count"> · {missing} to go</span>}
                </button>}
            </li>
          ))}
        </ol>
      </nav>
      <section className="owner-panel" aria-labelledby="step-heading">
        <h2 id="step-heading">{index(step)} {steps[step]}</h2>
        {step === 1 && <OwnerStepDetails key={`details-${product.id}`} product={product} onRefresh={setProduct}
          onSaved={(next, message) => { saved(next, message); setStep(2); }} />}
        {step === 2 && <OwnerProductPhotos product={product} onSaved={saved} />}
        {step === 3 && <OwnerStepSpecs key={`specs-${product.id}`} product={product} onSaved={(next, message) => { saved(next, message); setStep(4); }} />}
        {step === 4 && <OwnerStepReview product={product} onSaved={saved} onGoTo={setStep} />}
        <div className="owner-step-nav">
          {step > 1 && !archived && <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><span aria-hidden="true">←</span> {steps[step - 1]}</Button>}
          {step === 2 && <Button type="button" variant="outline" onClick={() => setStep(3)}>Next: {steps[3]} <span aria-hidden="true">→</span></Button>}
        </div>
      </section>
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}

function index(step: number) {
  return `Step ${step + 1} of ${steps.length}:`;
}
