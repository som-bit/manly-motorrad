"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { InvoiceLink } from "@/components/invoice-link";
import { WorkCustomer, WorkPage } from "@/features/custom-orders/customer-enquiries";
import { CustomOrderPayment } from "@/features/custom-orders/custom-order-payment";
import { CustomOrderProgress } from "@/features/custom-orders/custom-order-progress";
import { QuoteAmounts } from "@/features/custom-orders/enquiry-quote";
import { customOrderStatusLabel, formatLeadTime, WorkStatus } from "@/features/custom-orders/enquiry-status";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { customOrderHref, customOrdersPath, parseCustomOrder, type CustomOrder } from "@/lib/api/custom-orders";
import { enquiryHref, finishLabel } from "@/lib/api/enquiries";
import { safeOrderError } from "@/lib/api/orders";

/** An invoice exists once both stages are paid or not required. */
const settled = (order: CustomOrder) => order.status !== "canceled"
  && ["paid", "not_required"].includes(order.payments.advance.status) && ["paid", "not_required"].includes(order.payments.balance.status);

function OrderSpecs({ order }: { order: CustomOrder }) {
  const address = order.deliveryAddress;
  return <section className="shopping-summary checkout-panel" aria-labelledby="custom-order-specs-heading">
    <h2 id="custom-order-specs-heading">Your part</h2>
    <dl className="cart-summary-details work-details">
      <div><dt>Motorcycle</dt><dd>{order.bike.modelName} · {order.bike.year}</dd></div>
      <div><dt>Part</dt><dd>{order.part}</dd></div>
      <div><dt>Finish</dt><dd>{finishLabel[order.finish]}{order.finishNote && ` — ${order.finishNote}`}</dd></div>
      <div><dt>Lead time</dt><dd>{formatLeadTime(order.leadTime)}</dd></div>
      {order.paymentTerms && <div><dt>Payment terms</dt><dd>{order.paymentTerms}</dd></div>}
    </dl>
    <h3>Specification</h3>
    <p className="quote-specs">{order.specs}</p>
    <QuoteAmounts pricePaise={order.pricePaise} advancePaise={order.payments.advance.amountPaise}
      balancePaise={order.payments.balance.status === "not_required" ? 0 : order.payments.balance.amountPaise} />
    {address && <div>
      <h3>Delivery address</h3>
      <address className="field-help work-address">
        {[address.fullName, address.line1, address.line2, address.landmark, address.locality,
          [address.city, address.state, address.pincode].filter(Boolean).join(", "), address.phone]
          .filter(Boolean).map((line, index) => <span key={index}>{line}</span>)}
      </address>
    </div>}
    {settled(order) && <InvoiceLink kind="custom-orders" id={order.id} />}
    <Link className="brass-link" href={enquiryHref(order.enquiryId)}>View the original enquiry</Link>
  </section>;
}

function CustomOrderView({ id, justAccepted, initial }: { id: string; justAccepted: boolean; initial?: CustomOrder }) {
  const next = customOrderHref(id);
  const resource = useCustomerResource("customOrders.detail", `${customOrdersPath}/${id}`, parseCustomOrder, initial);
  // Payment responses carry a newer copy of the order than the first read.
  const [latest, setLatest] = useState<CustomOrder>();
  const order = latest ?? resource.data;

  if (resource.loading) return <LoadingRows label="Loading your custom order" variant="cart" count={2} />;
  if (resource.error) {
    if (resource.error.status === 404) return <StatePanel title="Custom order not found" description="This order isn’t available in your account."
      actions={<Button asChild variant="outline"><Link href="/enquiries">Back to My enquiries</Link></Button>} />;
    return <ApiFeedback error={safeOrderError(resource.error, "We couldn’t load this custom order.")} next={next}
      retry={resource.error.status === 401 ? undefined : resource.retry} />;
  }
  if (!order) return null;
  return <div className="work-stack">
    <WorkStatus status={order.status} label={customOrderStatusLabel[order.status]} live />
    {justAccepted && order.status === "awaiting_advance" &&
      <ActionConfirmation message="Quote accepted. Pay the advance to start production." />}
    <div className="checkout-grid">
      <section className="shopping-summary checkout-panel" aria-labelledby="custom-order-payment-heading">
        <h2 id="custom-order-payment-heading">Payments</h2>
        <CustomOrderPayment order={order} next={next} onOrder={setLatest} />
        <CustomOrderProgress order={order} />
      </section>
      <OrderSpecs order={order} />
    </div>
  </div>;
}

/** `initial`: the order already read on the server, when it could be. */
export function CustomOrderDetail({ id, justAccepted, initial }: { id?: string; justAccepted: boolean; initial?: CustomOrder }) {
  return <WorkPage title="Custom order" back={{ href: "/enquiries", label: "Back to My enquiries" }}>
    <WorkCustomer next={id ? customOrderHref(id) : "/enquiries"}>
      {id ? <CustomOrderView key={id} id={id} justAccepted={justAccepted} initial={initial} />
        : <StatePanel title="Custom order not found" description="This order isn’t available in your account." />}
    </WorkCustomer>
  </WorkPage>;
}
