import { moment, oneOf, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

export const ownerInvoicesPath = "/api/owner/invoices";

function invoice(value: unknown) {
  const row = record(value);
  const totals = record(row.totals);
  const sourceType = oneOf(["order", "custom_order"] as const, row.sourceType);
  return {
    id: recordId(row.id), number: text(row.number), sourceType, sourceId: recordId(row.sourceId), issuedAt: moment(row.issuedAt),
    buyerName: optionalText(row.buyerName),
    totals: {
      discountPaise: whole(totals.discountPaise), taxablePaise: whole(totals.taxablePaise), cgstPaise: whole(totals.cgstPaise),
      sgstPaise: whole(totals.sgstPaise), igstPaise: whole(totals.igstPaise), totalPaise: whole(totals.totalPaise),
    },
  };
}
export type OwnerInvoice = ReturnType<typeof invoice>;
export const parseOwnerInvoices = (value: unknown) => page(value, "invoices", invoice);

type Source = { sourceType: "order" | "custom_order"; sourceId: string };
const base = (source: Source) => "/api/owner/" + (source.sourceType === "order" ? "orders/" : "custom-orders/") + source.sourceId;
/** Same-origin PDF links: they open in a new tab with the owner's session cookie. */
export const ownerInvoicePdfHref = (source: Source) => base(source) + "/invoice/pdf";
export const ownerPackingSlipHref = (source: Source) => base(source) + "/packing-slip";
export const ownerSourceHref = (source: Source) => (source.sourceType === "order" ? "/admin/orders/" : "/admin/custom-orders/") + source.sourceId;
