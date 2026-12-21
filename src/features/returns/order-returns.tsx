"use client";

import Link from "next/link";
import { ActionConfirmation, ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { safeOrderError } from "@/lib/api/orders";
import {
  eligibilityPath, parseEligibility, parseReturns, returnFormHref, returnStatusLabel, returnsPath, type CustomerReturn,
} from "@/lib/api/returns";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
// An unpaid or canceled order has nothing to return, so it gets no returns panel.
const hiddenCodes = ["order_not_paid", "order_canceled"];

function ReturnStatus({ request }: { request: CustomerReturn }) {
  return <li className="shopping-summary checkout-panel">
    <p className="order-status" data-return={request.status}>{returnStatusLabel[request.status]}</p>
    <p className="field-help">Requested <time dateTime={request.createdAt}>{day.format(new Date(request.createdAt))}</time> · {request.reason}</p>
    <ul className="checkout-items">
      {request.items.map((item) => <li key={item.slug}><div><p>{item.name}</p><p className="field-help">Quantity {item.quantity}</p></div></li>)}
    </ul>
    <p className="field-help">{request.photoCount} {request.photoCount === 1 ? "photo" : "photos"} sent. Return shipping is paid by Manly Motorrad.</p>
    {request.resolutionNote && <p>{request.resolutionNote}</p>}
    <ol className="return-timeline" aria-label="Return progress">
      {request.timeline.map((step) => <li key={step.status + step.at}>
        {returnStatusLabel[step.status]} <time dateTime={step.at}>{day.format(new Date(step.at))}</time>
      </li>)}
    </ol>
  </li>;
}

/** Returns for one order: what has been asked, and whether a new return can be requested. */
export function OrderReturns({ orderId, justRequested }: { orderId: string; justRequested: boolean }) {
  const next = `/orders/${orderId}`;
  const eligibility = useCustomerResource("returns.eligibility", eligibilityPath(orderId), parseEligibility);
  const returns = useCustomerResource("returns.list", returnsPath, parseReturns);
  if (eligibility.loading || returns.loading) return <LoadingRows label="Loading returns" variant="cart" count={1} />;
  const failed = eligibility.error ?? returns.error;
  if (failed) return <ApiFeedback error={safeOrderError(failed, "We couldn’t load return details.")} next={next}
    retry={failed.status === 401 ? undefined : () => { eligibility.retry(); returns.retry(); }} />;
  const mine = (returns.data ?? []).filter((request) => request.orderId === orderId);
  const check = eligibility.data;
  if (!check || (!mine.length && check.code && hiddenCodes.includes(check.code))) return null;
  return <section className="shopping-summary checkout-panel" aria-labelledby="order-returns-heading">
    <h2 id="order-returns-heading">Returns</h2>
    {justRequested && <ActionConfirmation message="Return request sent. We’ll review your photos and update the status here." />}
    {mine.length > 0 && <ul className="orders-list">{mine.map((request) => <ReturnStatus key={request.id} request={request} />)}</ul>}
    {check.eligible
      ? <>
        <p>This order can be returned{check.windowEndsAt && <> until <time dateTime={check.windowEndsAt}>{day.format(new Date(check.windowEndsAt))}</time></>}.
          Return shipping is paid by Manly Motorrad.</p>
        <div><Button asChild><Link href={returnFormHref(orderId)}>Request return</Link></Button></div>
      </>
      : <p className="field-help" role="status">{check.message ?? "This order can’t be returned right now."}</p>}
  </section>;
}
