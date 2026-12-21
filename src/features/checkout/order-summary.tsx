import { business } from "@/data/business";
import Link from "next/link";
import { formatPaise, type OrderStatus, type OrderSummary } from "@/lib/api/customer";
import { fulfillmentStatuses, type CustomerOrder } from "@/lib/api/orders";

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  payment_processing: "Payment processing",
  paid: "Paid",
  canceled: "Canceled",
};
const orderDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export function OrderAmounts({ order }: { order: OrderSummary }) {
  return <>
    <p className="field-help">Placed <time dateTime={order.createdAt}>{orderDate.format(new Date(order.createdAt))}</time></p>
    <ul className="checkout-items">
      {order.items.map(({ slug, name, quantity, unitPricePaise }, index) => (
        <li key={slug + "-" + index}>
          <div>
            <Link href={"/products/" + slug}>{name}</Link>
            <p className="field-help">Quantity {quantity}</p>
          </div>
          <p>{formatPaise(unitPricePaise)} <span className="field-help">each</span></p>
        </li>
      ))}
    </ul>
    <dl className="cart-summary-details checkout-totals">
      <div><dt>Parts subtotal</dt><dd>{formatPaise(order.subtotalPaise)}</dd></div>
      {order.discountPaise > 0 && <div><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd>−{formatPaise(order.discountPaise)}</dd></div>}
      <div><dt>Shipping</dt><dd>{formatPaise(order.shippingPaise)}</dd></div>
      <div className="cart-subtotal"><dt>Total</dt><dd><strong>{formatPaise(order.totalPaise)}</strong></dd></div>
    </dl>
  </>;
}

export function DeliveryProgress({ order }: { order: CustomerOrder }) {
  const fulfillment = order.fulfillment;
  const current = fulfillmentStatuses.indexOf(fulfillment?.status ?? "unfulfilled");
  const showTracking = current >= 2 && (fulfillment?.carrier || fulfillment?.trackingNumber);
  return <section className="delivery-progress" aria-label="Delivery tracking">
    <h3>Delivery tracking</h3>
    <ol>
      {["Order Placed", "Packed", "Shipped", "Delivered"].map((label, index) => (
        <li key={label} data-complete={index <= current} aria-current={index === current ? "step" : undefined}>
          <span>{label}</span>{index < current && <span className="sr-only"> — complete</span>}
        </li>
      ))}
    </ol>
    {showTracking && <dl className="cart-summary-details">
      {fulfillment?.carrier && <div><dt>Courier</dt><dd>{fulfillment.carrier}</dd></div>}
      {fulfillment?.trackingNumber && <div><dt>Tracking number</dt><dd>{fulfillment.trackingNumber}</dd></div>}
    </dl>}
    {fulfillment?.status === "shipped" && <p className="field-help">
      Parcel not received? <a className="order-link" href={business.whatsappUrl} target="_blank" rel="noopener noreferrer">Contact us on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>
      {" "}or write to <a className="order-link" href={`mailto:${business.supportEmail}`}>{business.supportEmail}</a>.
    </p>}
  </section>;
}
