"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { logBrowserEvent } from "@/lib/api/browser";
import { formatPaise } from "@/lib/api/customer";
import type { RazorpayCheckout, RazorpayVerification } from "@/lib/api/orders";
import { BRAND_HEX } from "@/lib/theme";

type CheckoutOptions = {
  key: string; amount: number; currency: "INR"; name: string; description: string; order_id: string;
  theme: { color: string };
  retry: { enabled: boolean };
  handler: (response: unknown) => void;
  modal: { ondismiss: () => void };
};
type CheckoutModal = {
  open: () => void;
  close: () => void;
  on: (event: "payment.failed", listener: () => void) => void;
};
type CheckoutConstructor = new (options: CheckoutOptions) => CheckoutModal;
type RazorpayWindow = Window & { Razorpay?: CheckoutConstructor };

const checkoutScript = "https://checkout.razorpay.com/v1/checkout.js";
let loadingScript: Promise<CheckoutConstructor> | undefined;

function loadRazorpay(): Promise<CheckoutConstructor> {
  const browser: RazorpayWindow = window;
  if (typeof browser.Razorpay === "function") return Promise.resolve(browser.Razorpay);
  loadingScript ??= new Promise<CheckoutConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = checkoutScript;
    script.async = true;
    function cleanup() {
      clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
    }
    function fail() {
      cleanup();
      script.remove();
      reject(new Error("Checkout unavailable"));
    }
    const timeout = window.setTimeout(fail, 12_000);
    script.onload = () => {
      if (typeof browser.Razorpay !== "function") return fail();
      cleanup();
      resolve(browser.Razorpay);
    };
    script.onerror = fail;
    document.head.append(script);
  }).catch((error: unknown) => {
    loadingScript = undefined;
    throw error;
  });
  return loadingScript;
}

function verificationPayload(response: unknown, expectedOrderId: string): RazorpayVerification | undefined {
  if (!response || typeof response !== "object") return;
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = response as Record<string, unknown>;
  if (typeof razorpay_order_id !== "string" || razorpay_order_id !== expectedOrderId
    || typeof razorpay_payment_id !== "string" || !razorpay_payment_id.trim()
    || typeof razorpay_signature !== "string" || !razorpay_signature.trim()) return;
  return { razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature };
}

function closeModal(modal?: CheckoutModal) {
  try {
    modal?.close();
  } catch {
    // Closing the hosted dialog does not change the reserved order.
  }
}

type Stage = "opening" | "opened" | "verifying";
type ModalAttempt = { stage: Stage; modal?: CheckoutModal };

export function RazorpayPayment({ checkout, totalPaise, requestId, disabled, onBusyChange, onVerify }: {
  checkout: RazorpayCheckout; totalPaise: number; requestId?: string; disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onVerify: (payload: RazorpayVerification | undefined) => Promise<void>;
}) {
  const [stage, setStage] = useState<Stage>();
  const [message, setMessage] = useState("");
  const current = useRef<ModalAttempt | null>(null);
  const total = formatPaise(totalPaise);

  useLayoutEffect(() => () => {
    const attempt = current.current;
    current.current = null;
    closeModal(attempt?.modal);
  }, []);

  async function openCheckout() {
    if (disabled || current.current) return;
    const attempt: ModalAttempt = { stage: "opening" };
    current.current = attempt;
    setStage("opening");
    setMessage("");
    onBusyChange(true);

    function finish() {
      if (current.current !== attempt) return false;
      current.current = null;
      setStage(undefined);
      onBusyChange(false);
      return true;
    }

    try {
      const Razorpay = await loadRazorpay();
      if (current.current !== attempt) return;
      const modal = new Razorpay({
        key: checkout.keyId,
        amount: checkout.amountPaise,
        currency: "INR",
        name: "Manly Motorrad",
        description: "Carbon-fibre motorcycle parts",
        order_id: checkout.razorpayOrderId,
        theme: { color: BRAND_HEX.brass },
        retry: { enabled: false },
        handler(response) {
          if (current.current !== attempt || attempt.stage !== "opened") return;
          attempt.stage = "verifying";
          setStage("verifying");
          void onVerify(verificationPayload(response, checkout.razorpayOrderId)).then(finish, () => {
            if (finish()) setMessage("We couldn’t check your payment. Check the order before paying again.");
          });
        },
        modal: {
          ondismiss() {
            if (attempt.stage !== "opened" || !finish()) return;
            logBrowserEvent("ui.razorpay_modal_dismissed", requestId, { status: "dismissed" });
            setMessage("Payment cancelled. Your order is saved; pay whenever you are ready.");
          },
        },
      });
      attempt.modal = modal;
      modal.on("payment.failed", () => {
        if (attempt.stage !== "opened" || !finish()) return;
        logBrowserEvent("ui.razorpay_payment_failed", requestId, { status: "pending_payment", reason: "payment_declined" });
        setMessage("Payment wasn’t accepted. Try again or choose a different payment method.");
        closeModal(modal);
      });
      attempt.stage = "opened";
      setStage("opened");
      modal.open();
      logBrowserEvent("ui.razorpay_modal_opened", requestId, { status: "opened" });
    } catch {
      if (!finish()) return;
      closeModal(attempt.modal);
      logBrowserEvent("ui.razorpay_payment_failed", requestId, { status: "error", reason: "script_unavailable" });
      setMessage("Secure checkout couldn’t open. Your order is saved. Try again.");
    }
  }

  const status = stage === "opening" ? "Opening secure checkout…" : stage === "opened" ? "Secure checkout is open."
    : stage === "verifying" ? "Verifying your payment…" : "";
  return <div className="payment-form">
    {message && <Alert variant="destructive">{message}</Alert>}
    <div className="payment-submit">
      <span className="payment-total"><span>Total</span><strong>{total}</strong></span>
      <Button size="lg" disabled={disabled || Boolean(stage)} onClick={() => { void openCheckout(); }}>Pay {total}</Button>
    </div>
    <p role="status" className={status ? "field-help" : "sr-only"}>{status}</p>
  </div>;
}
