"use client";

import { createContext, Suspense, use, useCallback, useContext, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { BikeOption, BuilderCatalog } from "@/lib/anatomy";

type Selection = { bike: string | null; setBike: (bike: string | null) => void };
const BikeContext = createContext<Selection | null>(null);

/** The rider's bike, shared by the hero picker and the anatomy section; mirrored to ?bike= without a navigation. */
export function BikeSelectionProvider({ initialBike, children }: { initialBike: string | null; children: ReactNode }) {
  const [bike, setBikeState] = useState(initialBike);
  const setBike = useCallback((next: string | null) => {
    setBikeState(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("bike", next); else url.searchParams.delete("bike");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  const value = useMemo(() => ({ bike, setBike }), [bike, setBike]);
  return <BikeContext.Provider value={value}>{children}</BikeContext.Provider>;
}

export function useBikeSelection() {
  const value = useContext(BikeContext);
  if (!value) throw new Error("useBikeSelection needs BikeSelectionProvider");
  return value;
}

/** Bike options once the catalogue resolves; an unknown ?bike= value counts as no selection. */
export function useResolvedBike(catalog: BuilderCatalog) {
  const { bike } = useBikeSelection();
  const bikes = catalog.status === "ok" ? catalog.bikes : [];
  const current = bikes.find((option) => option.value === bike) ?? null;
  return { bikes, current };
}

export const catalogHref = (bike: string | null) => (bike ? `/catalog?${new URLSearchParams({ model: bike })}` : "/catalog");

function PickerSelect({ id, bikes, disabled }: { id: string; bikes: BikeOption[]; disabled?: boolean }) {
  const { bike, setBike } = useBikeSelection();
  const value = bikes.some((option) => option.value === bike) ? bike ?? "" : "";
  return (
    <NativeSelect id={id} name="model" value={value} disabled={disabled}
      onChange={(event) => setBike(event.target.value || null)}>
      <option value="">{disabled ? "Loading bikes…" : "All bikes"}</option>
      {bikes.map((option) => <option key={option.value} value={option.value}>{option.name}</option>)}
    </NativeSelect>
  );
}

function LoadedPicker({ id, catalog }: { id: string; catalog: Promise<BuilderCatalog> }) {
  const data = use(catalog);
  return <PickerSelect id={id} bikes={data.status === "ok" ? data.bikes : []} />;
}

/** "Which bike do you ride?" — usable before the catalogue loads (falls back to all parts). */
export function BikePicker({ catalog, label = "Which bike do you ride?", className }: { catalog: Promise<BuilderCatalog>; label?: string; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <Suspense fallback={<PickerSelect id={id} bikes={[]} disabled />}>
        <LoadedPicker id={id} catalog={catalog} />
      </Suspense>
    </div>
  );
}

/** Hero form: works as a plain GET to /catalog without JavaScript; with it, drops an empty filter. */
export function ShopPartsForm({ catalog, className, pickerClassName }: { catalog: Promise<BuilderCatalog>; className?: string; pickerClassName?: string }) {
  const { bike } = useBikeSelection();
  const router = useRouter();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(catalogHref(bike));
  }
  return (
    <form className={className} action="/catalog" method="get" onSubmit={submit}>
      <BikePicker catalog={catalog} className={pickerClassName} />
      <Button type="submit" size="lg">Shop parts</Button>
    </form>
  );
}
