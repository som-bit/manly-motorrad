import Link from "next/link";

/** One-line reminder of the refund rule, shown where a customer decides to buy. */
export function FinalSaleNote() {
  return <p className="field-help">
    All sales are final: no returns or exchanges. If your parcel never reaches you, you get a full refund.{" "}
    <Link className="order-link" href="/refund-policy">Refund policy</Link>
  </p>;
}
