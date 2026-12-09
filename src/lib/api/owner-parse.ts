import { isOrderId } from "@/lib/storefront-validation";

// Small strict readers shared by the workshop parsers. Each throws on a shape the API contract does not allow.
export function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid workshop response");
  return value as Record<string, unknown>;
}
export function list<T>(value: unknown, parse: (entry: unknown) => T) {
  if (!Array.isArray(value)) throw new Error("Invalid workshop list");
  return value.map(parse);
}
export function text(value: unknown) {
  if (typeof value !== "string") throw new Error("Invalid workshop text");
  return value;
}
export function optionalText(value: unknown) {
  return value == null ? null : text(value);
}
export function whole(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("Invalid workshop number");
  return value;
}
export function flag(value: unknown) {
  if (typeof value !== "boolean") throw new Error("Invalid workshop flag");
  return value;
}
export function recordId(value: unknown) {
  if (!isOrderId(value)) throw new Error("Invalid workshop id");
  return value;
}
export function moment(value: unknown) {
  const date = text(value);
  if (!Number.isFinite(Date.parse(date))) throw new Error("Invalid workshop date");
  return date;
}
export function optionalMoment(value: unknown) {
  return value == null ? null : moment(value);
}
/** Pick one of the allowed values, or fail. */
export function oneOf<const T extends readonly string[]>(allowed: T, value: unknown): T[number] {
  const found = allowed.find((entry) => entry === value);
  if (!found) throw new Error("Invalid workshop value");
  return found;
}
/** A page of results with the cursor for the next page. */
export function page<T>(value: unknown, key: string, parse: (entry: unknown) => T) {
  const data = record(value);
  const nextCursor = data.nextCursor === null ? null : text(data.nextCursor);
  return { items: list(data[key], parse), nextCursor };
}
export type Page<T> = { items: T[]; nextCursor: string | null };
