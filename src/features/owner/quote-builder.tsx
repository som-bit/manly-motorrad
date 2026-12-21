"use client";

import { useState, type FormEvent } from "react";
import { fieldError, type useCustomerResource } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { formatPaise } from "@/lib/api/customer";
import type { OwnerEnquiry } from "@/lib/api/owner-enquiries";

type Resource = ReturnType<typeof useCustomerResource<OwnerEnquiry>>;
type Problems = Partial<Record<"specs" | "price" | "advance" | "leadTime" | "validUntil", string>>;

/** Rupee text such as "12500" or "12,500.50" to whole paise; null when it isn't a valid amount. */
export function rupeesToPaise(input: string) {
  const clean = input.replace(/[,\s]/g, "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
const toRupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));
const toDateInput = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** Send a new quote, or revise the latest one: a revision is a new quote that replaces the live one. */
export function QuoteBuilder({ enquiry, resource, path, onSent }: { enquiry: OwnerEnquiry; resource: Resource; path: string; onSent: () => void }) {
  const latest = [...enquiry.quotes].reverse().find((quote) => quote.status !== "canceled");
  const live = enquiry.quotes.find((quote) => quote.status === "sent");
  const [specs, setSpecs] = useState(latest?.specs ?? "");
  const [price, setPrice] = useState(latest ? toRupees(latest.pricePaise) : "");
  const [advance, setAdvance] = useState(latest ? toRupees(latest.advancePaise) : "");
  const [minDays, setMinDays] = useState(latest ? String(latest.leadTime.minDays) : "");
  const [maxDays, setMaxDays] = useState(latest ? String(latest.leadTime.maxDays) : "");
  const [terms, setTerms] = useState(latest?.paymentTerms ?? "");
  const [validUntil, setValidUntil] = useState(() => toDateInput(new Date(Date.now() + 14 * 86_400_000).toISOString()));
  const [problems, setProblems] = useState<Problems>({});
  const [confirming, setConfirming] = useState(false);

  function check() {
    const found: Problems = {};
    const pricePaise = rupeesToPaise(price);
    const advancePaise = advance.trim() ? rupeesToPaise(advance) : undefined;
    const min = Number(minDays);
    const max = Number(maxDays);
    if (!specs.trim()) found.specs = "Describe what you will build.";
    if (!pricePaise || pricePaise < 100) found.price = "Enter the price in rupees, for example 12500.";
    if (advancePaise === null || (pricePaise && advancePaise !== undefined && advancePaise !== null && advancePaise > pricePaise)) found.advance = "The advance can’t be more than the price.";
    if (![min, max].every((value) => Number.isInteger(value) && value >= 1 && value <= 365) || min > max) found.leadTime = "Enter whole days from 1 to 365, shortest first.";
    if (!validUntil || new Date(validUntil + "T23:59:59+05:30").getTime() <= Date.now()) found.validUntil = "Pick a date in the future.";
    setProblems(found);
    return Object.keys(found).length === 0 && pricePaise ? { pricePaise, advancePaise } : undefined;
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amounts = check();
    if (!amounts) return;
    if (live && !confirming) { setConfirming(true); return; }
    const sent = await resource.write("owner.enquiries.quote", path + "/quotes", "POST", {
      specs: specs.trim(), pricePaise: amounts.pricePaise, ...(amounts.advancePaise !== undefined ? { advancePaise: amounts.advancePaise } : {}),
      leadTime: { minDays: Number(minDays), maxDays: Number(maxDays) }, ...(terms.trim() ? { paymentTerms: terms.trim() } : {}),
      validUntil: new Date(validUntil + "T23:59:59+05:30").toISOString(),
    });
    setConfirming(false);
    if (sent) onSent();
  }

  const apiField = (name: string) => fieldError(resource.writeError, name);
  const pricePaise = rupeesToPaise(price);
  const advancePaise = advance.trim() ? rupeesToPaise(advance) : null;
  return <form className="customer-form" onSubmit={(event) => { void send(event); }} noValidate aria-busy={resource.pending}>
    <h3>{live ? "Revise the quote" : latest ? "Send a new quote" : "Send a quote"}</h3>
    <p className="field-help">Shipping is included in the price. The balance is paid before dispatch.{live ? " Sending a revision replaces the live quote." : ""}</p>
    <Field>
      <FieldLabel htmlFor="quote-specs">What you will build</FieldLabel>
      <textarea id="quote-specs" rows={5} maxLength={4000} value={specs} readOnly={resource.pending}
        aria-invalid={Boolean(problems.specs ?? apiField("specs"))} onChange={(event) => { setSpecs(event.currentTarget.value); setConfirming(false); }} />
      {(problems.specs ?? apiField("specs")) && <FieldMessage>{problems.specs ?? apiField("specs")}</FieldMessage>}
    </Field>
    <div className="owner-filters">
      <Field>
        <FieldLabel htmlFor="quote-price">Price (₹)</FieldLabel>
        <input id="quote-price" inputMode="decimal" value={price} readOnly={resource.pending} aria-invalid={Boolean(problems.price)}
          onChange={(event) => { setPrice(event.currentTarget.value); setConfirming(false); }} />
        {problems.price && <FieldMessage>{problems.price}</FieldMessage>}
      </Field>
      <Field>
        <FieldLabel htmlFor="quote-advance">Advance (₹) <span className="field-optional">Optional</span></FieldLabel>
        <input id="quote-advance" inputMode="decimal" value={advance} readOnly={resource.pending} aria-invalid={Boolean(problems.advance)}
          onChange={(event) => { setAdvance(event.currentTarget.value); setConfirming(false); }} />
        {problems.advance && <FieldMessage>{problems.advance}</FieldMessage>}
      </Field>
    </div>
    {pricePaise && advancePaise !== null && advancePaise <= pricePaise && advance.trim() &&
      <p className="field-help" role="status">The customer pays {formatPaise(advancePaise)} now and {formatPaise(pricePaise - advancePaise)} before dispatch.</p>}
    <div className="owner-filters">
      <Field>
        <FieldLabel htmlFor="quote-min">Lead time from (days)</FieldLabel>
        <input id="quote-min" inputMode="numeric" value={minDays} readOnly={resource.pending} aria-invalid={Boolean(problems.leadTime)}
          onChange={(event) => { setMinDays(event.currentTarget.value); setConfirming(false); }} />
      </Field>
      <Field>
        <FieldLabel htmlFor="quote-max">Lead time to (days)</FieldLabel>
        <input id="quote-max" inputMode="numeric" value={maxDays} readOnly={resource.pending} aria-invalid={Boolean(problems.leadTime)}
          onChange={(event) => { setMaxDays(event.currentTarget.value); setConfirming(false); }} />
        {problems.leadTime && <FieldMessage>{problems.leadTime}</FieldMessage>}
      </Field>
      <Field>
        <FieldLabel htmlFor="quote-valid">Valid until</FieldLabel>
        <input id="quote-valid" type="date" value={validUntil} readOnly={resource.pending} aria-invalid={Boolean(problems.validUntil)}
          onChange={(event) => { setValidUntil(event.currentTarget.value); setConfirming(false); }} />
        {problems.validUntil && <FieldMessage>{problems.validUntil}</FieldMessage>}
      </Field>
    </div>
    <Field>
      <FieldLabel htmlFor="quote-terms">Payment terms <span className="field-optional">Optional</span></FieldLabel>
      <input id="quote-terms" maxLength={500} value={terms} readOnly={resource.pending} onChange={(event) => setTerms(event.currentTarget.value)} />
    </Field>
    <div className="storefront-actions">
      <Button type="submit" disabled={resource.pending}>
        {resource.pending ? "Sending…" : confirming ? "Confirm: replace the live quote" : live ? "Send revised quote" : "Send quote"}
      </Button>
      {confirming && <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>}
    </div>
  </form>;
}
