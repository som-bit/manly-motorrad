import { list, record, text, whole } from "@/lib/api/owner-parse";

// Owner reports (days are India time, IST, both ends inclusive; the range is at most 366 days):
// GET /api/owner/reports/sales-summary, /top-products, /orders.csv, each with ?from=YYYY-MM-DD&to=YYYY-MM-DD.
export const reportsBase = "/api/owner/reports";
export const maxReportDays = 366;

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const ist = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });

function day(value: unknown) {
  const date = text(value);
  if (!dayPattern.test(date) || !Number.isFinite(Date.parse(date + "T00:00:00Z"))) throw new Error("Invalid report date");
  return date;
}
// Net revenue is revenue minus refunds, so it can dip below zero.
function signed(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new Error("Invalid report number");
  return value;
}

export function parseSalesSummary(value: unknown) {
  const data = record(value);
  const range = record(data.range);
  return {
    from: day(range.from), to: day(range.to),
    orders: whole(data.orders), revenuePaise: whole(data.revenuePaise), averageOrderValuePaise: whole(data.averageOrderValuePaise),
    couponDiscountPaise: whole(data.couponDiscountPaise), couponOrders: whole(data.couponOrders),
    refunds: whole(data.refunds), refundedPaise: whole(data.refundedPaise), netRevenuePaise: signed(data.netRevenuePaise),
    daily: list(data.daily, (entry) => {
      const row = record(entry);
      return { date: day(row.date), orders: whole(row.orders), revenuePaise: whole(row.revenuePaise) };
    }),
  };
}
export type SalesSummary = ReturnType<typeof parseSalesSummary>;

export function parseTopProducts(value: unknown) {
  return list(record(value).products, (entry) => {
    const product = record(entry);
    return {
      productId: text(product.productId), slug: product.slug == null ? null : text(product.slug),
      name: product.name == null ? null : text(product.name), units: whole(product.units), revenuePaise: whole(product.revenuePaise),
    };
  });
}

/** Today's date in India, as YYYY-MM-DD. */
export const todayInIndia = () => ist.format(new Date());
export function shiftDay(date: string, days: number) {
  const moved = new Date(date + "T00:00:00Z");
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}
const spanDays = (from: string, to: string) => Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000) + 1;

/** The reason a range can't be reported, or null when it is fine. */
export function rangeProblem(from: string, to: string) {
  if (!dayPattern.test(from) || !dayPattern.test(to)) return "Pick a start and an end date.";
  if (from > to) return "The start date must be on or before the end date.";
  if (spanDays(from, to) > maxReportDays) return `Pick at most ${maxReportDays} days.`;
  if (to > todayInIndia()) return "The end date can’t be in the future.";
  return null;
}
export const reportQuery = (from: string, to: string) => `?from=${from}&to=${to}`;
