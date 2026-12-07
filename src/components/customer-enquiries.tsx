"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ApiFeedback, CustomerOnly, useCustomerResource } from "@/components/customer-resource";
import { customOrderStatusLabel, enquiryStatusLabel, WorkStatus, workDate } from "@/components/enquiry-status";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/customer-api";
import { customOrderHref, customOrdersPath, parseCustomOrders } from "@/lib/custom-order-api";
import { enquiriesPath, enquiryHref, finishLabel, parseEnquiries } from "@/lib/enquiry-api";
import { safeOrderError } from "@/lib/orders-api";

export function WorkPage({ title, back, children }: { title: string; back?: { href: string; label: string }; children: ReactNode }) {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    {back && <Link className="shopping-back" href={back.href}>← {back.label}</Link>}
    <header className="shopping-heading"><p className="eyebrow"><span className="accent-line" />Custom work</p><h1>{title}</h1></header>
    {children}
  </main>;
}

export function WorkCustomer({ next, children }: { next: string; children: ReactNode }) {
  return <CustomerOnly next={next} prompt="Sign in to see your enquiries"
    ownerMessage="Use a customer account to send enquiries. Owner enquiries are managed in the workshop."
    fallback={<LoadingRows label="Checking your session" variant="cart" count={1} />}>
    {children}
  </CustomerOnly>;
}

function CustomOrdersSection() {
  const orders = useCustomerResource("customOrders.list", customOrdersPath, parseCustomOrders);
  if (orders.loading) return <LoadingRows label="Loading your custom orders" variant="cart" count={1} />;
  if (orders.error) return <ApiFeedback error={safeOrderError(orders.error, "We couldn’t load your custom orders.")}
    next="/enquiries" retry={orders.error.status === 401 ? undefined : orders.retry} />;
  if (!orders.data?.length) return null;
  return <section aria-labelledby="custom-orders-heading" className="work-section">
    <h2 id="custom-orders-heading">Custom orders</h2>
    <ul className="orders-list">
      {orders.data.map((order) => {
        const due = order.status === "awaiting_advance" ? "advance"
          : order.payments.balance.status === "unpaid" && order.status !== "canceled" ? "balance" : null;
        return <li className="shopping-summary checkout-panel" key={order.id}>
          <h3>{order.part}</h3>
          <p className="field-help">{order.bike.modelName} · {order.bike.year} · {finishLabel[order.finish]}</p>
          <WorkStatus status={order.status} label={customOrderStatusLabel[order.status]} />
          <p className="work-row"><span>Total</span><strong className="storefront-price">{formatPaise(order.pricePaise)}</strong></p>
          <div><Button asChild variant={due ? "default" : "outline"}><Link href={customOrderHref(order.id)}>
            {due === "advance" ? "Pay advance" : due === "balance" ? "Pay balance" : "Track order"}
            <span className="sr-only"> for {order.part}</span>
          </Link></Button></div>
        </li>;
      })}
    </ul>
  </section>;
}

function EnquiriesSection() {
  const enquiries = useCustomerResource("enquiries.list", enquiriesPath, parseEnquiries);
  if (enquiries.loading) return <LoadingRows label="Loading your enquiries" variant="cart" />;
  if (enquiries.error) return <ApiFeedback error={safeOrderError(enquiries.error, "We couldn’t load your enquiries.")}
    next="/enquiries" retry={enquiries.error.status === 401 ? undefined : enquiries.retry} />;
  if (!enquiries.data?.length) return <StatePanel title="No enquiries yet"
    description="Tell us your bike and the part you have in mind. The workshop replies with a quote, lead time and price."
    actions={<Button asChild><Link href="/enquiries/new">Start an enquiry</Link></Button>} />;
  return <section aria-labelledby="enquiries-heading" className="work-section">
    <div className="work-section-head">
      <h2 id="enquiries-heading">Enquiries</h2>
      <Button asChild><Link href="/enquiries/new">New enquiry</Link></Button>
    </div>
    <ul className="orders-list">
      {enquiries.data.map((enquiry) => <li className="shopping-summary checkout-panel" key={enquiry.id}>
        <h3>{enquiry.part}</h3>
        <p className="field-help">
          {enquiry.bike.modelName} · {enquiry.bike.year} · {finishLabel[enquiry.finish]} · Sent{" "}
          <time dateTime={enquiry.createdAt}>{workDate.format(new Date(enquiry.createdAt))}</time>
        </p>
        <WorkStatus status={enquiry.status} label={enquiryStatusLabel[enquiry.status]} />
        <div><Button asChild variant={enquiry.status === "quoted" ? "default" : "outline"}><Link href={enquiryHref(enquiry.id)}>
          {enquiry.status === "quoted" ? "Review quote" : "View enquiry"}<span className="sr-only"> for {enquiry.part}</span>
        </Link></Button></div>
      </li>)}
    </ul>
  </section>;
}

export function CustomerEnquiries() {
  return <WorkPage title="My enquiries">
    <p className="work-intro">Custom carbon parts made for your motorcycle. Send photos and details, review the quote, and track the build.</p>
    <WorkCustomer next="/enquiries">
      <CustomOrdersSection />
      <EnquiriesSection />
    </WorkCustomer>
  </WorkPage>;
}
