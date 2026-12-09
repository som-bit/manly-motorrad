/**
 * Pure aggregation for the owner dashboard. Inputs are parsed backend records; output is
 * display-ready series, KPIs and insight sentences. Business totals come from the API's own
 * paid-order amounts; this only groups and sums them by day, part and bike model.
 * Replace with the backend reports endpoint when it exists (see docs/decisions.md).
 */
export const INSIGHT_RANGES = [7, 30, 90] as const;
export type InsightRange = typeof INSIGHT_RANGES[number];

export type InsightOrder = {
  status: string;
  createdAt: string;
  netPaise: number;
  fulfillment: "unfulfilled" | "packed" | "shipped" | "delivered";
  items: { slug: string; name: string; revenuePaise: number }[];
};
export type InsightEnquiry = { status: string; createdAt: string; latestQuoteStatus: string | null };
export type InsightCustomOrder = { status: string; balanceDuePaise: number; balanceStatus: string | null };

export type DayPoint = { date: string; salesPaise: number; orders: number; enquiries: number };
export type RankedRow = { label: string; valuePaise: number; href?: string };
export type StageRow = { stage: string; count: number };
export type Kpi = { current: number; previous: number | null };
export type RangeInsights = {
  netSales: Kpi;
  orders: Kpi;
  averageOrder: Kpi;
  newEnquiries: Kpi;
  topParts: RankedRow[];
  byModel: RankedRow[];
};
export type OwnerInsights = {
  generatedAt: string;
  /** Oldest → newest, one entry per India day, covering two of the longest range. */
  days: DayPoint[];
  ranges: Record<InsightRange, RangeInsights>;
  awaitingQuote: number;
  attention: { toPack: number; quotesExpiring: number; openQuotes: number; lowStock: number; unpaidBalances: number };
  funnel: StageRow[];
  pipeline: StageRow[];
  /** True when paging stopped before the full window was read. */
  partial: boolean;
};

const indiaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
export const dayKey = (date: Date) => indiaDay.format(date);

function windowDays(now: Date, length: number) {
  const today = new Date(dayKey(now) + "T00:00:00.000Z");
  return Array.from({ length }, (_, index) => new Date(today.getTime() - (length - 1 - index) * 86_400_000).toISOString().slice(0, 10));
}

function rank(totals: Map<string, { label: string; value: number; href?: string }>, limit: number): RankedRow[] {
  return Array.from(totals.values()).filter((row) => row.value > 0).sort((a, b) => b.value - a.value).slice(0, limit)
    .map(({ label, value, href }) => ({ label, valuePaise: value, ...(href ? { href } : {}) }));
}

export function computeInsights(input: {
  now: Date;
  orders: InsightOrder[];
  enquiries: InsightEnquiry[];
  customOrders: InsightCustomOrder[];
  quotesExpiring: number;
  lowStock: number;
  modelsBySlug: Map<string, string[]>;
  partial: boolean;
}): OwnerInsights {
  const longest = INSIGHT_RANGES[INSIGHT_RANGES.length - 1];
  const keys = windowDays(input.now, longest * 2);
  const index = new Map(keys.map((key, position) => [key, position]));
  const days: DayPoint[] = keys.map((date) => ({ date, salesPaise: 0, orders: 0, enquiries: 0 }));
  const paid = input.orders.filter((order) => order.status === "paid");
  const paidByDay = paid.map((order) => ({ order, position: index.get(dayKey(new Date(order.createdAt))) }));
  for (const { order, position } of paidByDay) {
    if (position === undefined) continue;
    days[position].salesPaise += order.netPaise;
    days[position].orders += 1;
  }
  for (const enquiry of input.enquiries) {
    const position = index.get(dayKey(new Date(enquiry.createdAt)));
    if (position !== undefined) days[position].enquiries += 1;
  }

  const total = (from: number, to: number, pick: (day: DayPoint) => number) => days.slice(from, to).reduce((sum, day) => sum + pick(day), 0);
  const ranges = {} as Record<InsightRange, RangeInsights>;
  for (const range of INSIGHT_RANGES) {
    const end = days.length;
    const start = end - range;
    const previousAvailable = start - range >= 0;
    const kpi = (pick: (day: DayPoint) => number): Kpi => ({
      current: total(start, end, pick),
      previous: previousAvailable ? total(start - range, start, pick) : null,
    });
    const netSales = kpi((day) => day.salesPaise);
    const orders = kpi((day) => day.orders);
    const average = (sales: number, count: number) => (count ? Math.round(sales / count) : 0);
    const parts = new Map<string, { label: string; value: number; href: string }>();
    const models = new Map<string, { label: string; value: number }>();
    for (const { order, position } of paidByDay) {
      if (position === undefined || position < start) continue;
      for (const item of order.items) {
        const part = parts.get(item.slug) ?? { label: item.name, value: 0, href: `/products/${item.slug}` };
        part.value += item.revenuePaise;
        parts.set(item.slug, part);
        // Revenue for a part that fits several bikes is shared evenly between them.
        const fits = input.modelsBySlug.get(item.slug);
        const names = fits?.length ? fits : ["Unassigned"];
        for (const name of names) {
          const model = models.get(name) ?? { label: name, value: 0 };
          model.value += Math.round(item.revenuePaise / names.length);
          models.set(name, model);
        }
      }
    }
    ranges[range] = {
      netSales,
      orders,
      averageOrder: { current: average(netSales.current, orders.current), previous: netSales.previous === null || orders.previous === null ? null : average(netSales.previous, orders.previous) },
      newEnquiries: kpi((day) => day.enquiries),
      topParts: rank(parts, 5),
      byModel: rank(models, 6),
    };
  }

  const fulfilmentAtLeast = (stages: InsightOrder["fulfillment"][]) => paid.filter((order) => stages.includes(order.fulfillment)).length;
  const customAtLeast = (statuses: string[]) => input.customOrders.filter((order) => statuses.includes(order.status)).length;
  const liveEnquiries = input.enquiries.filter((enquiry) => enquiry.status !== "withdrawn");
  const quoted = liveEnquiries.filter((enquiry) => enquiry.latestQuoteStatus !== null || ["quoted", "accepted"].includes(enquiry.status)).length;

  return {
    generatedAt: input.now.toISOString(),
    days,
    ranges,
    awaitingQuote: input.enquiries.filter((enquiry) => enquiry.status === "submitted").length,
    attention: {
      toPack: paid.filter((order) => order.fulfillment === "unfulfilled").length,
      quotesExpiring: input.quotesExpiring,
      openQuotes: input.enquiries.filter((enquiry) => enquiry.status === "quoted").length,
      lowStock: input.lowStock,
      unpaidBalances: input.customOrders.filter((order) => order.balanceDuePaise > 0 && order.balanceStatus !== "paid" && order.status !== "canceled").length,
    },
    funnel: [
      { stage: "Paid", count: paid.length },
      { stage: "Packed", count: fulfilmentAtLeast(["packed", "shipped", "delivered"]) },
      { stage: "Shipped", count: fulfilmentAtLeast(["shipped", "delivered"]) },
      { stage: "Delivered", count: fulfilmentAtLeast(["delivered"]) },
    ],
    pipeline: [
      { stage: "Enquiry", count: liveEnquiries.length },
      { stage: "Quoted", count: Math.max(quoted, input.customOrders.length) },
      { stage: "Accepted", count: input.customOrders.filter((order) => order.status !== "canceled").length },
      { stage: "In production", count: customAtLeast(["in_production", "quality_check", "ready_for_dispatch", "shipped", "delivered"]) },
      { stage: "Dispatched", count: customAtLeast(["shipped", "delivered"]) },
    ],
    partial: input.partial,
  };
}

/** Percent change, or null when there is no previous period to compare. */
export function percentChange({ current, previous }: Kpi) {
  if (previous === null) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}
