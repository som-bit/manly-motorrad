/** Download link for a customer’s own GST invoice. The PDF opens in a new tab through the signed-in proxy. */
export function InvoiceLink({ kind, id }: { kind: "orders" | "custom-orders"; id: string }) {
  return <p><a className="brass-link" href={`/api/users/me/${kind}/${id}/invoice/pdf`} target="_blank" rel="noopener">
    Download invoice (PDF)<span className="sr-only"> (opens in a new tab)</span></a></p>;
}
