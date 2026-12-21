"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useSession } from "@/components/auth-session";
import { ApiFeedback, CustomerOnly, SignInLink, useCustomerResource } from "@/components/customer-resource";
import { OrderPayment } from "@/features/checkout/order-payment";
import { OrderAmounts, orderStatusLabel } from "@/features/checkout/order-summary";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { OrderReturns } from "@/features/returns/order-returns";
import { parseOrders } from "@/lib/api/customer";
import { parseReturns, returnStatusLabel, returnsPath } from "@/lib/api/returns";
import { orderHref, orderStatusHref, ordersPath, safeOrderError } from "@/lib/api/orders";

function OrdersCustomer({ next, children }: { next: string; children: ReactNode }) {
  const { session } = useSession();
  const [hadCustomerSession, setHadCustomerSession] = useState(false);
  if (!hadCustomerSession && session.user?.role === "customer") setHadCustomerSession(true);
  if (hadCustomerSession && session.status === "guest") return <section className="shopping-summary checkout-panel checkout-session">
    <p role="status">Your session expired. Sign in again to see your orders.</p>
    <div><SignInLink next={next} /></div>
  </section>;
  return <CustomerOnly next={next} prompt="Sign in to see your orders"
    ownerMessage="Use a customer account to see orders."
    fallback={<LoadingRows label="Checking your session" variant="cart" count={1} />}>
    {children}
  </CustomerOnly>;
}

type Orders = ReturnType<typeof parseOrders>;

function OrdersList({ initial }: { initial?: Orders }) {
  const orders = useCustomerResource("orders.list", ordersPath, parseOrders, initial);
  // Return status per order. A failed read only hides the badges; the orders still show.
  const returns = useCustomerResource("returns.list", returnsPath, parseReturns);
  if (orders.loading) return <LoadingRows label="Loading your orders" variant="cart" />;
  if (orders.error) return <ApiFeedback
    error={safeOrderError(orders.error, "We couldn’t load your orders.")}
    next="/orders" retry={orders.error.status === 401 ? undefined : orders.retry} />;
  if (!orders.data?.length) return <StatePanel title="No orders yet." description="Once you pay for a part, it shows up here with its progress."
    actions={<Button asChild><Link href="/catalog">See all parts</Link></Button>} />;
  return <ul className="orders-list">
    {orders.data.map((order) => (
      <li className="shopping-summary checkout-panel" key={order.id}>
        <h2>Order {order.id}</h2>
        <p className="order-status" data-status={order.status}>{orderStatusLabel[order.status]}</p>
        {returns.data?.filter((request) => request.orderId === order.id).map((request) => (
          <p className="order-status" data-return={request.status} key={request.id}>{returnStatusLabel[request.status]}</p>
        ))}
        <OrderAmounts order={order} />
        <div><Button asChild variant="outline"><Link href={orderHref(order.id)}>
          {order.status === "pending_payment" ? "Manage payment" : "View order"}<span className="sr-only"> {order.id}</span>
        </Link></Button></div>
      </li>
    ))}
  </ul>;
}

/** `initialOrders`: the list already read on the server, when it could be. */
export function CustomerOrders({ initialOrders }: { initialOrders?: Orders }) {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Your account</p><h1>My Orders</h1></header>
    <OrdersCustomer next="/orders"><OrdersList initial={initialOrders} /></OrdersCustomer>
  </main>;
}

export function CustomerOrder({ id, checkPayment, justReturned = false }: { id?: string; checkPayment: boolean; justReturned?: boolean }) {
  const next = id ? (checkPayment ? orderStatusHref(id) : orderHref(id)) : "/orders";
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href="/orders">← Back to My Orders</Link>
    <header className="shopping-heading"><p className="eyebrow">Your account</p><h1>Order details</h1></header>
    <OrdersCustomer next={next}>
      {!id ? <StatePanel title="We can’t find that order." description="It isn’t linked to the account you’re signed in with." />
        : <OrderPayment key={next} id={id} next={next} checkPayment={checkPayment} render={(payment, summary) => (
          <>
          <div className="checkout-grid">
            <section className="shopping-summary checkout-panel" aria-labelledby="order-status-heading">
              <h2 id="order-status-heading">Payment status</h2>
              {payment}
            </section>
            <section className="shopping-summary checkout-panel" aria-labelledby="order-summary-heading">
              <h2 id="order-summary-heading">Order summary</h2>
              <p className="field-help">Order {id}</p>
              {summary}
            </section>
          </div>
          <OrderReturns orderId={id} justRequested={justReturned} />
          </>
        )} />}
    </OrdersCustomer>
  </main>;
}
