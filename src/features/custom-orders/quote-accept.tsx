import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/auth-session";
import { ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { AuthError } from "@/lib/api/client";
import { logBrowserEvent } from "@/lib/api/browser";
import { addressesPath, formatPaise, parseAddresses } from "@/lib/api/customer";
import { customOrderHref } from "@/lib/api/custom-orders";
import { acceptQuote, enquiryConflictMessage, type EnquiryQuote } from "@/lib/api/enquiries";

// Choose where the finished part ships, then accept; the backend snapshots that address on the custom order.
export function QuoteAccept({ enquiryId, quote, disabled, onBusyChange, onConflict, next }: {
  enquiryId: string; quote: EnquiryQuote; disabled: boolean; next: string;
  onBusyChange: (busy: boolean) => void; onConflict: () => void;
}) {
  const router = useRouter();
  const { reload } = useSession();
  const addresses = useCustomerResource("account.addresses.list", addressesPath, parseAddresses);
  const [chosen, setChosen] = useState<string>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError>();
  const selected = chosen ?? addresses.data?.find((address) => address.isDefault)?.id ?? addresses.data?.[0]?.id;

  async function accept() {
    if (!selected || pending) return;
    setPending(true);
    onBusyChange(true);
    setError(undefined);
    try {
      const { customOrderId } = await acceptQuote(enquiryId, quote.id, selected);
      logBrowserEvent("ui.enquiry_quote_decided");
      router.push(customOrderHref(customOrderId) + "?accepted=1");
    } catch (failure) {
      const known = failure instanceof AuthError ? failure : new AuthError("We couldn’t accept the quote. Try again.", 502);
      const conflict = enquiryConflictMessage(known);
      setError(conflict ? new AuthError(conflict, 409, [], null, known.requestId)
        : known.status === 404 ? new AuthError("That address is no longer saved. Choose another one.", 404, [], null, known.requestId) : known);
      if (known.status === 401) void reload();
      if (conflict) onConflict();
      setPending(false);
      onBusyChange(false);
    }
  }

  if (addresses.loading) return <LoadingRows label="Loading your saved addresses" variant="address" count={1} />;
  if (addresses.error) return <ApiFeedback error={addresses.error} next={next} retry={addresses.retry} />;
  if (!addresses.data?.length) return <div className="form-warning">
    <p>Add a delivery address before accepting. The finished part ships there, and shipping is already included in the price.</p>
    <Button asChild variant="outline"><Link href="/account#saved-addresses-title">Add an address</Link></Button>
  </div>;

  return <div className="quote-accept">
    <fieldset className="checkout-addresses" disabled={disabled || pending}>
      <legend className="checkout-address-prompt">Deliver to</legend>
      {addresses.data.map((address) => <label className="checkout-address" key={address.id}>
        <input type="radio" name={`address-${quote.id}`} value={address.id} checked={selected === address.id}
          onChange={() => setChosen(address.id)} />
        <span className="checkout-address-copy">
          <strong>{address.label || address.recipientName}</strong>
          <span>{[address.addressLine1, address.locality, address.cityOrDistrict, address.pincode].filter(Boolean).join(", ")}</span>
        </span>
      </label>)}
    </fieldset>
    <ApiFeedback error={error} next={next} focus />
    <div className="storefront-actions">
      <Button size="lg" disabled={disabled || pending || !selected} onClick={() => { void accept(); }}>
        {pending ? "Accepting…" : `Accept and pay ${formatPaise(quote.advancePaise)} advance`}
      </Button>
    </div>
    <p className="field-help">You’ll pay the advance on the next screen. Accepting doesn’t charge you.</p>
    <p className="field-help">Custom parts are made to order and are final: no returns, exchanges or refunds, except a full refund if the parcel never reaches you.</p>
    <p role="status" className="sr-only">{pending ? "Accepting the quote…" : ""}</p>
  </div>;
}
