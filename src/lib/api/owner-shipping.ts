import { oneOf, record, text, whole, list } from "@/lib/api/owner-parse";

// Checkout shipping in GET/PATCH /api/owner/settings. null means not set, so checkout stays closed.
export const ownerSettingsPath = "/api/owner/settings";
export const priceModes = ["final_inr"] as const;
const maxFeePaise = 10_000_000;
const maxPincodes = 1000;
const pincodePattern = /^[1-9][0-9]{5}$/;

export type ShippingSettings = {
  priceMode: (typeof priceModes)[number] | null;
  flatShippingPaise: number | null;
  serviceablePincodes: "ALL_INDIA" | string[] | null;
};

export function parseShippingSettings(value: unknown): ShippingSettings {
  const shipping = record(record(record(value).settings).shipping);
  const pins = shipping.serviceablePincodes;
  return {
    priceMode: shipping.priceMode === null ? null : oneOf(priceModes, shipping.priceMode),
    flatShippingPaise: shipping.flatShippingPaise === null ? null : whole(shipping.flatShippingPaise),
    serviceablePincodes: pins === null || pins === "ALL_INDIA" ? pins : list(pins, text),
  };
}

export const paiseToRupees = (paise: number) => paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);

/** "149.50" → 14950; null when it isn't an amount the API accepts. */
export function rupeesToPaise(input: string) {
  const match = /^([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const paise = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return paise <= maxFeePaise ? paise : null;
}

/** PIN codes separated by commas, spaces or new lines; a string says what is wrong. */
export function readPincodes(input: string): string[] | string {
  const pins = Array.from(new Set(input.split(/[\s,]+/).filter(Boolean)));
  if (!pins.length) return "Enter at least one PIN code.";
  if (pins.length > maxPincodes) return `Enter at most ${maxPincodes} PIN codes.`;
  const wrong = pins.find((pin) => !pincodePattern.test(pin));
  return wrong ? `“${wrong}” isn’t a six-digit PIN code.` : pins;
}
