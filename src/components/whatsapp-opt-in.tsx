import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The mobile number the updates will go to; null when none is saved yet. */
  phone: string | null;
  disabled?: boolean;
  /** When true and there is no phone, link to the account page where one can be added. */
  linkToAccount?: boolean;
  className?: string;
};

/** Consent checkbox for WhatsApp order and build updates. Unticked unless the customer already agreed. */
export function WhatsAppOptIn({ id, checked, onChange, phone, disabled, linkToAccount, className }: Props) {
  const helpId = id + "-help";
  const blocked = !phone;
  return <div className={cn("grid gap-1", className)}>
    <label htmlFor={id} className="check-row">
      <input id={id} type="checkbox" checked={checked && !blocked} disabled={disabled || blocked} aria-describedby={helpId}
        onChange={(event) => onChange(event.currentTarget.checked)} />
      <span>Send me order updates on WhatsApp</span>
    </label>
    <p id={helpId} className="field-help">
      {phone ? <>Updates go to <strong>{phone}</strong>. Untick any time.</>
        : <>Add an Indian mobile number to turn this on.{linkToAccount && <> <Link href="/account#profile-title">Add a number</Link></>}</>}
    </p>
  </div>;
}
