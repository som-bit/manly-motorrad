import { customOrderStatusLabel, workDate } from "@/features/custom-orders/enquiry-status";
import type { CustomOrder, CustomOrderStatus } from "@/lib/api/custom-orders";

const steps: { status: CustomOrderStatus; label: string }[] = [
  { status: "awaiting_advance", label: "Quote accepted" },
  { status: "accepted", label: "Advance paid" },
  { status: "in_production", label: "In production" },
  { status: "quality_check", label: "Quality check" },
  { status: "ready_for_dispatch", label: "Ready for dispatch" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

// Built on the order page's .delivery-progress markup: complete steps carry a brass bar, the current one is aria-current.
export function CustomOrderProgress({ order }: { order: CustomOrder }) {
  if (order.status === "canceled") return <p className="form-warning">This custom order was canceled.</p>;
  const current = steps.findIndex((step) => step.status === order.status);
  const shipment = order.shipment;
  return <section className="delivery-progress custom-order-progress" aria-label="Build progress">
    <h3>Build progress</h3>
    <ol>
      {steps.map((step, index) => <li key={step.status} data-complete={index <= current} aria-current={index === current ? "step" : undefined}>
        <span>{step.label}</span>
        {index < current && <span className="sr-only"> — complete</span>}
        {index === current && <span className="sr-only"> — current: {customOrderStatusLabel[order.status]}</span>}
      </li>)}
    </ol>
    {shipment && (shipment.carrier || shipment.trackingNumber || shipment.shippedAt) && <dl className="cart-summary-details">
      {shipment.carrier && <div><dt>Courier</dt><dd>{shipment.carrier}</dd></div>}
      {shipment.trackingNumber && <div><dt>Tracking number</dt><dd>{shipment.trackingNumber}</dd></div>}
      {shipment.shippedAt && <div><dt>Shipped</dt><dd><time dateTime={shipment.shippedAt}>{workDate.format(new Date(shipment.shippedAt))}</time></dd></div>}
      {shipment.deliveredAt && <div><dt>Delivered</dt><dd><time dateTime={shipment.deliveredAt}>{workDate.format(new Date(shipment.deliveredAt))}</time></dd></div>}
    </dl>}
  </section>;
}
