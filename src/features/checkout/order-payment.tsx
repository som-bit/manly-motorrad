"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { RazorpayPayment } from "@/features/checkout/razorpay-payment";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { formatPaise, type OrderStatus, type OrderSummary } from "@/lib/api/customer";
import {
  cancelOrder, getOrder, isActiveOrder, isTemporaryOrderError, orderConflict, orderStatusHref, resumeOrder,
  fulfillmentStatuses, safeOrderError, verifyOrderPayment, type CustomerOrder, type RazorpayCheckout, type RazorpayVerification,
} from "@/lib/api/orders";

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
      <div><dt>Shipping</dt><dd>{formatPaise(order.shippingPaise)}</dd></div>
      <div className="cart-subtotal"><dt>Total</dt><dd><strong>{formatPaise(order.totalPaise)}</strong></dd></div>
    </dl>
  </>;
}

function DeliveryProgress({ order }: { order: CustomerOrder }) {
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
  </section>;
}

export type OrderSeed = { order: CustomerOrder; razorpay?: RazorpayCheckout; requestId?: string };
type Activity = "check" | "poll" | "resume" | "cancel" | "verify";
type StatusCheck = "once" | "active" | "processing";

export function OrderPayment({ id, next, seed, checkPayment = false, onReviewCheckout, render }: {
  id: string; next: string; seed?: OrderSeed; checkPayment?: boolean; onReviewCheckout?: () => void;
  render: (payment: ReactNode, summary: ReactNode) => ReactNode;
}) {
  const { reload } = useSession();
  const router = useRouter();
  const [order, setOrder] = useState(seed?.order);
  const [paymentOptions, setPaymentOptions] = useState(() => seed?.razorpay && seed.order.status === "pending_payment"
    ? { razorpay: seed.razorpay, requestId: seed.requestId } : undefined);
  const [initialRead] = useState<StatusCheck | undefined>(
    checkPayment || seed?.order.status === "payment_processing" ? "active" : !seed ? "processing" : undefined,
  );
  const [activity, setActivity] = useState<Activity | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [readError, setReadError] = useState<AuthError>();
  const [actionError, setActionError] = useState<AuthError>();
  const [waitingForStatus, setWaitingForStatus] = useState(checkPayment);
  const task = useRef<AbortController | null>(null);
  const confirmingRef = useRef(false);

  const checkStatus = useCallback((mode: StatusCheck = "once") => {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    let polling = mode === "active";
    setActivity(polling ? "poll" : "check");
    setReadError(undefined);
    let nextTick: ReturnType<typeof setTimeout> | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    controller.signal.addEventListener("abort", () => {
      clearTimeout(nextTick);
      clearTimeout(deadline);
    }, { once: true });

    function stop() {
      if (task.current !== controller) return;
      task.current = null;
      controller.abort();
      setActivity(null);
    }

    async function tick() {
      try {
        const { data, requestId } = await getOrder(id, controller.signal);
        if (controller.signal.aborted) return;
        if (!polling && mode === "processing" && data.status === "payment_processing") {
          polling = true;
          setActivity("poll");
          deadline = setTimeout(stop, 27_000);
        }
        if (polling) logBrowserEvent("ui.order_status_polled", requestId, { status: data.status });
        setReadError(undefined);
        setOrder(data);
        setPaymentOptions((current) => data.status === "pending_payment" && current?.razorpay.amountPaise === data.totalPaise
          ? current : undefined);
        if (!isActiveOrder(data.status)) setWaitingForStatus(false);
        if (polling && isActiveOrder(data.status)) nextTick = setTimeout(tick, 2200);
        else stop();
      } catch (error) {
        if (controller.signal.aborted) return;
        const failure = safeOrderError(error, "We couldn’t check this order’s status.");
        if (polling) logBrowserEvent("ui.order_status_polled", failure.requestId, { status: "error", reason: "api_error" });
        if (failure.status === 404 || failure.status === 401) {
          setOrder(undefined);
          setPaymentOptions(undefined);
        }
        setReadError(failure);
        if (failure.status === 401) void reload();
        if (polling && isTemporaryOrderError(failure.status)) nextTick = setTimeout(tick, 2200);
        else stop();
      }
    }

    if (polling) deadline = setTimeout(stop, 27_000);
    void tick();
  }, [id, reload]);

  useEffect(() => {
    if (initialRead) checkStatus(initialRead);
    function stop() {
      task.current?.abort();
      task.current = null;
    }
    function onPageHide() {
      stop();
      setActivity(null);
    }
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      const interruptedPayment = confirmingRef.current;
      if (interruptedPayment) {
        confirmingRef.current = false;
        setConfirming(false);
        setPaymentOptions(undefined);
        setWaitingForStatus(true);
      }
      checkStatus(interruptedPayment ? "active" : "processing");
    }
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      stop();
    };
  }, [checkStatus, initialRead]);

  async function mutate(action: "resume" | "cancel") {
    if (task.current || confirmingRef.current || order?.status !== "pending_payment") return;
    const controller = new AbortController();
    task.current = controller;
    setActivity(action);
    setActionError(undefined);
    setReadError(undefined);
    setPaymentOptions(undefined);
    let recheck = false;
    let poll = false;
    try {
      if (action === "resume") {
        const { data, requestId } = await resumeOrder(id, controller.signal);
        if (controller.signal.aborted) return;
        setOrder(data.order);
        setWaitingForStatus(false);
        if (data.order.status === "pending_payment") setPaymentOptions({ razorpay: data.razorpay, requestId });
        poll = data.order.status === "payment_processing";
        logBrowserEvent("ui.checkout_payment_started", requestId, { status: data.order.status });
      } else {
        const { data, requestId } = await cancelOrder(id, controller.signal);
        if (controller.signal.aborted) return;
        setOrder(data);
        setWaitingForStatus(false);
        if (data.status === "canceled") logBrowserEvent("ui.order_canceled", requestId, { status: data.status });
        else {
          recheck = true;
          poll = data.status === "payment_processing";
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const { code } = orderConflict(error);
      const failure = safeOrderError(error, code === "order_not_cancelable" ? "The order is no longer cancelable."
        : action === "resume" ? "We couldn’t resume payment."
        : "We couldn’t confirm cancellation. Check the order’s current status before trying again.");
      setActionError(failure);
      logBrowserEvent(code ? "ui.checkout_payment_conflict" : "ui.checkout_payment_error", failure.requestId,
        code ? { status: "conflict", reason: code } : { status: "error", reason: "api_error" });
      if (failure.status === 401) void reload();
      else recheck = action === "cancel" || failure.status === 404 || failure.status === 409;
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setActivity(null);
      }
    }
    if (!controller.signal.aborted && (recheck || poll)) checkStatus(poll ? "active" : "processing");
  }

  function setModalBusy(value: boolean) {
    confirmingRef.current = value;
    setConfirming(value);
  }

  function followPayment() {
    if (next === "/checkout") {
      setActivity("poll");
      router.push(orderStatusHref(id));
    } else {
      checkStatus("active");
    }
  }

  async function verify(payload: RazorpayVerification | undefined) {
    if (task.current) return;
    setWaitingForStatus(true);
    setActionError(undefined);
    if (!payload) {
      logBrowserEvent("ui.razorpay_payment_failed", paymentOptions?.requestId, { status: "error", reason: "invalid_callback" });
      setPaymentOptions(undefined);
      setModalBusy(false);
      followPayment();
      return;
    }
    const controller = new AbortController();
    task.current = controller;
    setActivity("verify");
    let follow = false;
    let recheck = false;
    try {
      const { data, requestId } = await verifyOrderPayment(id, payload, controller.signal);
      if (controller.signal.aborted) return;
      setOrder(data);
      logBrowserEvent("ui.razorpay_payment_verified", requestId, { status: data.status });
      follow = isActiveOrder(data.status);
      if (!follow) setWaitingForStatus(false);
    } catch (error) {
      if (controller.signal.aborted) return;
      const failure = safeOrderError(error, "We couldn’t verify your payment. Check your order status before paying again.");
      logBrowserEvent("ui.razorpay_payment_failed", failure.requestId ?? paymentOptions?.requestId, { status: "error", reason: "api_error" });
      if (isTemporaryOrderError(failure.status)) follow = true;
      else {
        setActionError(failure);
        if (failure.status === 401) {
          follow = next === "/checkout";
          void reload();
        } else recheck = true;
      }
    } finally {
      if (!controller.signal.aborted) {
        task.current = null;
        setPaymentOptions(undefined);
        setModalBusy(false);
        setActivity(null);
      }
    }
    if (!controller.signal.aborted) {
      if (follow) followPayment();
      else if (recheck) checkStatus("processing");
    }
  }

  const active = order && isActiveOrder(order.status);
  const busy = activity !== null || confirming;
  const payment = <>
    {order && <p className="order-status" data-status={order.status} role="status">{orderStatusLabel[order.status]}</p>}
    {!order && !readError && <LoadingRows label="Loading order" count={1} variant="cart" />}
    {readError?.status === 404 ? <StatePanel headingLevel={3} title="Order not found" description="This order isn’t available in your account."
      actions={onReviewCheckout ? <Button variant="outline" onClick={onReviewCheckout}>Check checkout again</Button>
        : <Button asChild variant="outline"><Link href="/orders">Back to My Orders</Link></Button>} />
      : <ApiFeedback error={readError} next={next}
        retry={readError?.status !== 401 && !active && !busy && !waitingForStatus ? () => checkStatus("processing") : undefined} />}
    {!order && activity === "poll" && <p role="status">Checking payment status…</p>}
    {!order && !busy && waitingForStatus && readError?.status !== 404 && readError?.status !== 401 &&
      <div><Button variant="outline" onClick={() => checkStatus()}>Check payment status</Button></div>}
    {order?.status === "paid" && <Alert variant="success" role="status">Payment confirmed. Your order is paid.</Alert>}
    {order?.status === "canceled" && <Alert role="status">This order was canceled.</Alert>}
    {order && active && <>
      {activity === "poll" && <p role="status">Checking payment status…</p>}
      {activity === "check" && <p role="status">Checking the order…</p>}
      {activity === "resume" && <p role="status">Preparing secure payment…</p>}
      {activity === "cancel" && <p role="status">Canceling order…</p>}
      {!busy && order.status === "payment_processing" && <p>Payment is still processing. Check its status again shortly.</p>}
      {!busy && waitingForStatus && order.status === "pending_payment" && <p>Payment has not been confirmed. Check its status before trying again.</p>}
      {!busy && <ApiFeedback error={actionError} next={next} />}
      {onReviewCheckout && order.status === "pending_payment" && !paymentOptions && !busy &&
        <p>Resume this order, or cancel it before changing delivery or starting another.</p>}
      {order.status === "pending_payment" && paymentOptions && <RazorpayPayment
        checkout={paymentOptions.razorpay} totalPaise={order.totalPaise} requestId={paymentOptions.requestId}
        disabled={busy} onBusyChange={setModalBusy} onVerify={verify} />}
      <div className="storefront-actions">
        {order.status === "pending_payment" && !paymentOptions &&
          <Button disabled={busy} onClick={() => { void mutate("resume"); }}>Resume payment</Button>}
        {order.status === "pending_payment" &&
          <Button variant="outline" disabled={busy} onClick={() => { void mutate("cancel"); }}>Cancel order</Button>}
        {!paymentOptions && <Button variant="outline" disabled={busy} onClick={() => checkStatus()}>Check payment status</Button>}
      </div>
    </>}
    {order?.status === "canceled" && onReviewCheckout && <div>
      <Button onClick={onReviewCheckout}>Review checkout</Button>
    </div>}
  </>;

  const summary = order ? <>
    <OrderAmounts order={order} />
    {order.status === "paid" && next !== "/checkout" && <DeliveryProgress order={order} />}
  </> : readError
    ? <p className="field-help">Order amounts aren’t available.</p>
    : <LoadingRows label="Loading order summary" variant="cart" count={1} />;
  return render(payment, summary);
}
