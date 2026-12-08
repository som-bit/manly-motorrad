"use client";

import Link from "next/link";
import { useEffect } from "react";

export type ToastMessage = { id: number; text: string; href?: string; linkLabel?: string };

/** One polite status toast, bottom-left; hides after 6s or on dismiss. */
export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && <div className="toast" key={toast.id}>
        <p>{toast.text}</p>
        {toast.href && <Link href={toast.href} target="_blank" rel="noopener">{toast.linkLabel ?? "View on site"} <span aria-hidden="true">↗</span></Link>}
        <button type="button" className="toast-dismiss" onClick={onDismiss} aria-label="Dismiss message">×</button>
      </div>}
    </div>
  );
}
