"use client";

import { FieldError, invalidProps } from "@/features/owner/owner-field-error";
import { Button } from "@/components/ui/button";
import type { FieldErrors, SpecsDraft } from "@/lib/owner-product-form";

type Entry = SpecsDraft["fitment"][number];

/** Fitment rows (bike, years, variant) plus notes. Rows with no bike are dropped on save. */
export function OwnerFitmentFields({ entries, notes, errors, onEntries, onNotes }: {
  entries: Entry[];
  notes: string;
  errors: FieldErrors;
  onEntries: (entries: Entry[]) => void;
  onNotes: (notes: string) => void;
}) {
  const update = (index: number, key: keyof Entry, value: string) =>
    onEntries(entries.map((entry, at) => at === index ? { ...entry, [key]: value } : entry));
  return (
    <fieldset className="owner-fitment-fields">
      <legend>Fits these bikes</legend>
      <p className="field-help">One row per bike. Leave years blank if it fits every year. With no bikes listed, customers are asked to check with you.</p>
      {entries.map((entry, index) => {
        const row = index + 1;
        return (
          <div className="owner-fitment-row" key={index}>
            <label htmlFor={`fit-model-${index}`}>Bike {row}<input id={`fit-model-${index}`} value={entry.modelName} maxLength={100} {...invalidProps(`fit-model-${index}`, errors)}
              onChange={(event) => update(index, "modelName", event.currentTarget.value)} placeholder="Interceptor 650" />
              <FieldError id={`fit-model-${index}`} errors={errors} />
            </label>
            <label htmlFor={`fit-years-${index}`}>Years<input id={`fit-years-${index}`} value={entry.years} {...invalidProps(`fit-years-${index}`, errors)}
              onChange={(event) => update(index, "years", event.currentTarget.value)} placeholder="2019-2024" />
              <FieldError id={`fit-years-${index}`} errors={errors} />
            </label>
            <label htmlFor={`fit-variant-${index}`}>Variant <span className="field-optional">Optional</span><input id={`fit-variant-${index}`} value={entry.variant} maxLength={100}
              {...invalidProps(`fit-variant-${index}`, errors)} onChange={(event) => update(index, "variant", event.currentTarget.value)} />
              <FieldError id={`fit-variant-${index}`} errors={errors} />
            </label>
            <Button type="button" variant="ghost" size="sm" aria-label={`Remove bike ${row}`}
              onClick={() => onEntries(entries.filter((_, at) => at !== index))}>Remove</Button>
          </div>
        );
      })}
      {entries.length < 50 && <Button type="button" variant="outline" size="sm"
        onClick={() => onEntries([...entries, { modelName: "", years: "", variant: "" }])}>Add a bike</Button>}
      <label htmlFor="fitment-notes">Fitment notes <span className="field-optional">Optional</span>
        <textarea id="fitment-notes" rows={3} maxLength={1000} value={notes} {...invalidProps("fitment-notes", errors)} onChange={(event) => onNotes(event.currentTarget.value)} />
      </label>
      <FieldError id="fitment-notes" errors={errors} />
    </fieldset>
  );
}
