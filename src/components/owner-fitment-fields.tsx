"use client";

import { Button } from "@/components/ui/button";
import type { DetailsDraft } from "@/lib/owner-products";

type Entry = DetailsDraft["fitment"][number];

/** Fitment rows (model, years, variant) plus notes. Empty rows are dropped on save. */
export function OwnerFitmentFields({ entries, notes, problem, onEntries, onNotes }: {
  entries: Entry[];
  notes: string;
  problem: (field: string) => string | undefined;
  onEntries: (entries: Entry[]) => void;
  onNotes: (notes: string) => void;
}) {
  const update = (index: number, key: keyof Entry, value: string) =>
    onEntries(entries.map((entry, at) => at === index ? { ...entry, [key]: value } : entry));
  return (
    <fieldset className="owner-fitment-fields">
      <legend>Fitment</legend>
      <p className="field-help">One row per bike. Leave years blank if it fits every year.</p>
      {entries.map((entry, index) => {
        const row = index + 1;
        return (
          <div className="owner-fitment-row" key={index}>
            <label htmlFor={`fit-model-${index}`}>Bike model {row}<input id={`fit-model-${index}`} value={entry.modelName} maxLength={100}
              onChange={(event) => update(index, "modelName", event.currentTarget.value)} placeholder="Interceptor 650" /></label>
            <label htmlFor={`fit-years-${index}`}>Years<input id={`fit-years-${index}`} value={entry.years} inputMode="numeric"
              aria-invalid={Boolean(problem(`fitment.${index}`))} onChange={(event) => update(index, "years", event.currentTarget.value)} placeholder="2019-2024" /></label>
            <label htmlFor={`fit-variant-${index}`}>Variant <span className="field-optional">Optional</span><input id={`fit-variant-${index}`} value={entry.variant} maxLength={100}
              onChange={(event) => update(index, "variant", event.currentTarget.value)} /></label>
            <Button type="button" variant="ghost" size="sm" aria-label={`Remove bike ${row}`}
              onClick={() => onEntries(entries.filter((_, at) => at !== index))}>Remove</Button>
            {problem(`fitment.${index}`) && <p className="field-error">{problem(`fitment.${index}`)}</p>}
          </div>
        );
      })}
      {entries.length < 50 && <Button type="button" variant="outline" size="sm"
        onClick={() => onEntries([...entries, { modelName: "", years: "", variant: "" }])}>Add a bike</Button>}
      <label htmlFor="fitment-notes">Fitment notes <span className="field-optional">Optional</span>
        <textarea id="fitment-notes" rows={3} maxLength={1000} value={notes} onChange={(event) => onNotes(event.currentTarget.value)} />
      </label>
    </fieldset>
  );
}
