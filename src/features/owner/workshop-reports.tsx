"use client";

import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ApiFeedback, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { workshopDate } from "@/features/owner/owner-format";
import { formatPaise } from "@/lib/api/customer";
import { ownerFeedback } from "@/lib/api/owner";
import {
  parseSalesSummary, parseTopProducts, rangeProblem, reportQuery, reportsBase, shiftDay, todayInIndia, type SalesSummary,
} from "@/lib/api/owner-reports";

const count = new Intl.NumberFormat("en-IN");
const presets = [{ label: "Last 7 days", days: 7 }, { label: "Last 30 days", days: 30 }, { label: "Last 90 days", days: 90 }];

function Cards({ summary }: { summary: SalesSummary }) {
  const cards: [string, string, string?][] = [
    ["Orders", count.format(summary.orders)],
    ["Revenue", formatPaise(summary.revenuePaise)],
    ["Average order", formatPaise(summary.averageOrderValuePaise)],
    ["Coupon discounts", formatPaise(summary.couponDiscountPaise), `${count.format(summary.couponOrders)} ${summary.couponOrders === 1 ? "order" : "orders"}`],
    ["Refunded", formatPaise(summary.refundedPaise), `${count.format(summary.refunds)} ${summary.refunds === 1 ? "refund" : "refunds"}`],
    ["Net revenue", summary.netRevenuePaise < 0 ? "−" + formatPaise(-summary.netRevenuePaise) : formatPaise(summary.netRevenuePaise)],
  ];
  return <ul className="report-cards" aria-label="Sales summary">
    {cards.map(([label, value, note]) => <li key={label}>
      <p className="eyebrow">{label}</p><p className="report-value">{value}</p>{note && <p className="field-help">{note}</p>}
    </li>)}
  </ul>;
}

/** Sales reports for a date range (India time): summary cards, daily sales, top products and a CSV of orders. */
export function WorkshopReports() {
  const [from, setFrom] = useState(() => shiftDay(todayInIndia(), -29));
  const [to, setTo] = useState(todayInIndia);
  const problem = rangeProblem(from, to);
  const query = reportQuery(from, to);
  // An invalid range reads nothing: the path stays on the last good one until the inputs are fixed.
  const [valid, setValid] = useState(query);
  if (!problem && valid !== query) setValid(query);
  const summary = useCustomerResource("owner.reports.summary", `${reportsBase}/sales-summary${valid}`, parseSalesSummary);
  const top = useCustomerResource("owner.reports.top_products", `${reportsBase}/top-products${valid}&limit=10`, parseTopProducts);
  if (summary.error?.status === 403) return <AccessDenied />;
  const today = todayInIndia();
  const busy = summary.loading || top.loading;
  const maxRevenue = Math.max(1, ...(summary.data?.daily.map((row) => row.revenuePaise) ?? []));

  return <>
    <form className="owner-filters customer-surface" onSubmit={(event) => event.preventDefault()} aria-label="Report dates">
      <label>From<input type="date" value={from} max={to || today} onChange={(event) => setFrom(event.target.value)} /></label>
      <label>To<input type="date" value={to} min={from} max={today} onChange={(event) => setTo(event.target.value)} /></label>
      <div className="report-presets" role="group" aria-label="Quick ranges">
        {presets.map(({ label, days }) => <Button key={days} type="button" variant="outline"
          onClick={() => { setTo(today); setFrom(shiftDay(today, 1 - days)); }}>{label}</Button>)}
      </div>
      <div>{problem
        ? <Button type="button" variant="outline" disabled>Download CSV</Button>
        : <Button asChild variant="outline"><a href={`${reportsBase}/orders.csv${query}`} download>Download CSV<span className="sr-only"> of orders from {from} to {to}</span></a></Button>}</div>
    </form>
    {problem && <p className="field-error" role="alert">{problem}</p>}
    <p className="field-help" role="status">{busy ? "Loading report…" : summary.data ? `Showing ${workshopDate(summary.data.from + "T00:00:00+05:30")} to ${workshopDate(summary.data.to + "T00:00:00+05:30")}, India time. Revenue counts paid orders.` : ""}</p>
    <ApiFeedback error={summary.error ? ownerFeedback(summary.error, "We couldn’t load the sales summary.") : undefined} next="/admin/reports"
      retry={summary.error && summary.error.status !== 401 ? summary.retry : undefined} />
    {summary.loading && <LoadingRows label="Loading the sales summary" />}
    {summary.data && <>
      <Cards summary={summary.data} />
      <section className="customer-surface owner-order-results" aria-labelledby="daily-heading">
        <h2 id="daily-heading">Daily sales</h2>
        {summary.data.orders === 0 ? <p className="field-help">No paid orders in this range.</p>
          : <table className="report-table"><thead><tr><th scope="col">Day</th><th scope="col">Orders</th><th scope="col">Revenue</th></tr></thead>
            <tbody>{summary.data.daily.map((row) => <tr key={row.date}>
              <th scope="row"><time dateTime={row.date}>{workshopDate(row.date + "T00:00:00+05:30")}</time></th>
              <td>{row.orders}</td>
              <td><span className="report-bar" style={{ inlineSize: `${Math.round((row.revenuePaise / maxRevenue) * 100)}%` }} aria-hidden="true" />{formatPaise(row.revenuePaise)}</td>
            </tr>)}</tbody></table>}
      </section>
    </>}
    <section className="customer-surface owner-order-results" aria-labelledby="top-heading">
      <h2 id="top-heading">Top products</h2>
      {top.loading && <LoadingRows label="Loading top products" />}
      <ApiFeedback error={top.error ? ownerFeedback(top.error, "We couldn’t load top products.") : undefined} next="/admin/reports"
        retry={top.error && top.error.status !== 401 ? top.retry : undefined} />
      {top.data && (top.data.length ? <table className="report-table"><thead><tr><th scope="col">Product</th><th scope="col">Units</th><th scope="col">Revenue</th></tr></thead>
        <tbody>{top.data.map((product) => <tr key={product.productId}>
          <th scope="row">{product.name ?? "Removed product"}</th><td>{count.format(product.units)}</td><td>{formatPaise(product.revenuePaise)}</td>
        </tr>)}</tbody></table> : <p className="field-help">No sales in this range.</p>)}
    </section>
  </>;
}
