/**
 * Which Razorpay keys the storefront accepts from the API. Test keys only unless the build sets
 * NEXT_PUBLIC_RAZORPAY_MODE=live, which accepts live keys only. The value is a mode, not a secret;
 * Next inlines it at build time, so changing it needs a rebuild.
 */
const keyPrefix = process.env.NEXT_PUBLIC_RAZORPAY_MODE === "live" ? "rzp_live_" : "rzp_test_";

export function isAcceptedRazorpayKey(keyId: unknown): keyId is string {
  return typeof keyId === "string" && keyId.startsWith(keyPrefix) && /^rzp_(?:test|live)_\S+$/.test(keyId);
}
