import { ownerInvoicePdfHref, ownerPackingSlipHref } from "@/lib/api/owner-invoices";

/** Invoice and packing slip for a paid order or settled custom order, opened as PDFs in a new tab. */
export function WorkshopDocuments({ sourceType, sourceId, invoiceReady }: {
  sourceType: "order" | "custom_order"; sourceId: string; invoiceReady: boolean;
}) {
  const source = { sourceType, sourceId };
  return <section aria-labelledby={`documents-${sourceId}`}>
    <h3 id={`documents-${sourceId}`}>Documents</h3>
    {invoiceReady ? <div className="storefront-actions">
      <a className="order-link" href={ownerInvoicePdfHref(source)} target="_blank" rel="noopener">Invoice PDF<span className="sr-only"> (opens in a new tab)</span></a>
      <a className="order-link" href={ownerPackingSlipHref(source)} target="_blank" rel="noopener">Packing slip<span className="sr-only"> (opens in a new tab)</span></a>
    </div> : <p className="field-help">The invoice and packing slip are available once the order is paid in full.</p>}
  </section>;
}
