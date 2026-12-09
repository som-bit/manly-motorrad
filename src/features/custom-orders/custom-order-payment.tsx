import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { paymentStatusLabel, WorkStatus, workDateTime } from "@/features/custom-orders/enquiry-status";
import { RazorpayPayment } from "@/features/checkout/razorpay-payment";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { formatPaise } from "@/lib/api/customer";
import {
  customOrderConflictMessages, getCustomOrder, resumeCustomOrderPayment, verifyCustomOrderPayment,
  type CustomOrder, type PaymentStage,
} from "@/lib/api/custom-orders";
import { isTemporaryOrderError, safeOrderError, type RazorpayCheckout, type RazorpayVerification } from "@/lib/api/orders";

type Checkout = { stage: PaymentStage; razorpay: RazorpayCheckout; requestId?: string };
type Activity = "resume" | "verify" | "poll";
const stageTitle: Record<PaymentStage, string> = { advance: "Advance", balance: "Balance" };

function paymentError(error: unknown, fallback: string) {
  if (error instanceof AuthError && error.status === 409) {
    const code = error.code ?? error.fields.find((field) => field.code)?.code;
    if (code && customOrderConflictMessages[code]) return new AuthError(customOrderConflictMessages[code], 409, [], null, error.requestId);
  }
  if (error instanceof AuthError && error.status === 503) {
    return new AuthError("Secure payment is temporarily unavailable. Nothing was charged. Try again in a few minutes.", 503, [], null, error.requestId);
  }
  return safeOrderError(error, fallback);
}

// The stage the customer can pay now: the advance first, then the balance as soon as the advance is paid.
function payableStage(order: CustomOrder): PaymentStage | null {
  if (order.status === "canceled") return null;
  if (order.payments.advance.status !== "paid") return "advance";
  return order.payments.balance.status === "not_required" || order.payments.balance.status === "paid" ? null : "balance";
}

export function CustomOrderPayment({ order, next, onOrder }: { order: CustomOrder; next: string; onOrder: (order: CustomOrder) => void }) {
  const { reload } = useSession();
  const [checkout, setCheckout] = useState<Checkout>();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [error, setError] = useState<AuthError>();
  const [notice, setNotice] = useState("");
  const task = useRef<AbortController | null>(null);
  const stage = payableStage(order);
  const id = order.id;

  useEffect(() => () => task.current?.abort(), []);

  const poll = useCallback((watched: PaymentStage) => {
    task.current?.abort();
    const controller = new AbortController();
    task.current = controller;
    setActivity("poll");
    const deadline = Date.now() + 27_000;
    async function tick() {
      try {
        const { data, requestId } = await getCustomOrder(id, controller.signal);
        if (controller.signal.aborted) return;
        logBrowserEvent("ui.custom_order_status_polled", requestId);
        onOrder(data);
        const status = data.payments[watched].status;
        if (status === "paid") setNotice(`${stageTitle[watched]} payment confirmed.`);
        if ((status === "processing" || status === "unpaid") && Date.now() < deadline) { setTimeout(() => { void tick(); }, 2200); return; }
        if (status !== "paid") setNotice("We haven’t confirmed this payment yet. Check again in a few minutes before paying again.");
      } catch (failure) {
        if (controller.signal.aborted) return;
        const known = safeOrderError(failure, "We couldn’t check the payment status.");
        if (isTemporaryOrderError(known.status) && Date.now() < deadline) { setTimeout(() => { void tick(); }, 2200); return; }
        setError(known);
      }
      if (task.current === controller) { task.current = null; setActivity(null); }
    }
    void tick();
  }, [id, onOrder]);

  async function resume(payStage: PaymentStage) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setActivity("resume");
    setError(undefined);
    setNotice("");
    try {
      const { data, requestId } = await resumeCustomOrderPayment(id, payStage, controller.signal);
      if (controller.signal.aborted) return;
      onOrder(data.order);
      logBrowserEvent("ui.custom_order_payment_started", requestId);
      if (data.razorpay) setCheckout({ stage: payStage, razorpay: data.razorpay, requestId });
      else if (data.order.payments[payStage].status === "processing") { task.current = null; poll(payStage); return; }
    } catch (failure) {
      if (controller.signal.aborted) return;
      const known = paymentError(failure, "We couldn’t start the payment. Try again.");
      setError(known);
      if (known.status === 401) void reload();
    }
    if (task.current === controller) { task.current = null; setActivity(null); }
  }

  async function verify(payload: RazorpayVerification | undefined) {
    if (!checkout) return;
    const payStage = checkout.stage;
    // Unmounting the Razorpay panel skips its own busy reset, so clear it here.
    setCheckout(undefined);
    setModalBusy(false);
    if (!payload) { poll(payStage); return; }
    const controller = new AbortController();
    task.current = controller;
    setActivity("verify");
    try {
      const { data, requestId } = await verifyCustomOrderPayment(id, payStage, payload, controller.signal);
      if (controller.signal.aborted) return;
      onOrder(data);
      logBrowserEvent("ui.custom_order_payment_verified", requestId);
      task.current = null;
      if (data.payments[payStage].status === "paid") { setNotice(`${stageTitle[payStage]} payment confirmed.`); setActivity(null); }
      else poll(payStage);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const known = paymentError(failure, "We couldn’t verify your payment. Check the status below before paying again.");
      task.current = null;
      if (isTemporaryOrderError(known.status)) { poll(payStage); return; }
      setError(known);
      setActivity(null);
      if (known.status === 401) void reload();
    }
  }

  const busy = activity !== null || modalBusy;
  return <div className="work-stack">
    {(["advance", "balance"] as const).map((key) => {
      const payment = order.payments[key];
      return <div className="work-row" key={key}>
        <span>{stageTitle[key]}{key === "balance" && payment.status === "unpaid" && <span className="field-help"> · Due before dispatch</span>}</span>
        <span className="work-row-value">
          <strong className="storefront-price">{payment.status === "not_required" ? "None" : formatPaise(payment.amountPaise)}</strong>
          <WorkStatus status={payment.status} label={paymentStatusLabel[payment.status]} />
        </span>
        {payment.paidAt && <span className="field-help">Paid <time dateTime={payment.paidAt}>{workDateTime.format(new Date(payment.paidAt))}</time></span>}
      </div>;
    })}
    {notice && <Alert variant={/confirmed/.test(notice) ? "success" : "warning"} role="status">{notice}</Alert>}
    <ApiFeedback error={error} next={next} focus />
    {activity === "poll" && <p role="status" className="field-help">Checking payment status…</p>}
    {activity === "resume" && <p role="status" className="field-help">Preparing secure payment…</p>}
    {checkout && <RazorpayPayment checkout={checkout.razorpay} totalPaise={checkout.razorpay.amountPaise}
      requestId={checkout.requestId} disabled={activity !== null} onBusyChange={setModalBusy} onVerify={verify} />}
    {stage && !checkout && order.payments[stage].status === "unpaid" && <div className="storefront-actions">
      <Button size="lg" disabled={busy} onClick={() => { void resume(stage); }}>
        Pay {stage} {formatPaise(order.payments[stage].amountPaise)}
      </Button>
    </div>}
    {stage && order.payments[stage].status === "processing" && activity === null && <div className="storefront-actions">
      <p className="field-help">Your payment is processing. This usually takes under a minute.</p>
      <Button variant="outline" onClick={() => poll(stage)}>Check payment status</Button>
    </div>}
    {!stage && order.status !== "canceled" && <p className="field-help">Nothing to pay right now. Thank you.</p>}
  </div>;
}
