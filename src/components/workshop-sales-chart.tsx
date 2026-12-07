"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { formatPaise } from "@/lib/customer-api";
import type { OwnerDashboard } from "@/lib/owner-api";

export function WorkshopSalesChart({ series }: { series: OwnerDashboard["salesSeries"] }) {
  const [days, setDays] = useState<7 | 30>(7);
  const [selected, setSelected] = useState<string>();
  const gradientId = useId();
  const rows = [...series].sort((left, right) => left.date.localeCompare(right.date)).slice(-days);
  const active = rows.find((row) => row.date === selected) ?? rows.at(-1);
  const max = Math.max(1, ...rows.map((row) => row.revenuePaise));
  const baseline = 170;
  const step = 600 / Math.max(1, rows.length);
  return <div className="owner-chart">
    <div className="storefront-actions" role="group" aria-label="Sales chart range">
      {([7, 30] as const).map((range) => <Button key={range} variant={days === range ? "default" : "outline"}
        size="sm" aria-pressed={days === range} onClick={() => { setDays(range); setSelected(undefined); }}>{range}D</Button>)}
    </div>
    {active ? <>
      <svg viewBox="0 0 600 184" className="owner-chart-plot" role="group" aria-label="Gross paid sales by day in India time">
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DDB963" /><stop offset="1" stopColor="#C9A24D" /></linearGradient></defs>
        <path d="M0 170H600" className="owner-chart-axis" />
        {rows.map((row, index) => {
          const height = Math.max(2, row.revenuePaise / max * 150);
          const details = `${row.date}: ${formatPaise(row.revenuePaise)}, ${row.ordersCount} paid orders`;
          return <g key={row.date} data-active={active.date === row.date}>
            <rect className="owner-chart-bar" x={index * step + step * .21} y={baseline - height} width={step * .58} height={height} rx="2" fill={`url(#${gradientId})`} aria-hidden="true" />
            <rect className="owner-chart-hit" x={index * step + 1} y={3} width={step - 2} height={177}
              role="button" tabIndex={0} aria-label={details} aria-pressed={active.date === row.date}
              onMouseEnter={() => setSelected(row.date)} onFocus={() => setSelected(row.date)} onClick={() => setSelected(row.date)}
              onKeyDown={(event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  setSelected(row.date);
                }
              }}><title>{details}</title></rect>
          </g>;
        })}
      </svg>
      <div className="owner-chart-labels" aria-hidden="true"><span>{rows[0].date}</span><span>{rows.at(-1)?.date}</span></div>
      <label className="owner-chart-picker">Inspect a date (IST)
        <NativeSelect value={active.date} onChange={(event) => setSelected(event.target.value)}>
          {rows.map(({ date }) => <option key={date} value={date}>{date}</option>)}
        </NativeSelect>
      </label>
      <p role="status" className="owner-chart-value"><time dateTime={active.date}>{active.date}</time> · <strong>{formatPaise(active.revenuePaise)}</strong> · {active.ordersCount} paid orders</p>
      <details><summary>View sales table</summary>
        <table className="owner-data-table">
          <caption className="sr-only">Gross paid sales by day, India time</caption>
          <thead><tr><th scope="col">Date (IST)</th><th scope="col">Revenue</th><th scope="col">Paid orders</th></tr></thead>
          <tbody>{rows.map(({ date, revenuePaise, ordersCount }) => <tr key={date}>
            <th scope="row"><time dateTime={date}>{date}</time></th><td>{formatPaise(revenuePaise)}</td><td>{ordersCount}</td>
          </tr>)}</tbody>
        </table>
      </details>
    </> : <p className="field-help">No sales series is available.</p>}
  </div>;
}
