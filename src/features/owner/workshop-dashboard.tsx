"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/components/auth-session";
import { orderStatusLabel } from "@/features/checkout/order-summary";
import { fulfillmentLabel } from "@/features/owner/workshop-orders";
import { WorkshopSalesChart } from "@/features/owner/workshop-sales-chart";
import { WorkshopStock } from "@/features/owner/workshop-stock";
import { formatPaise } from "@/lib/api/customer";
import { ownerDashboardPath, ownerOrderHref, ownerRequest, parseDashboard, type OwnerDashboard, type StockProduct } from "@/lib/api/owner";
import styles from "./workshop-dashboard.module.css";

const number = new Intl.NumberFormat("en-IN");
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const placedDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

const availabilityLabels: Record<string, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  made_to_order: "Made to order",
  coming_soon: "Coming soon",
};

const publicationLabels: Record<string, string> = {
  published: "Published",
  draft: "Draft",
  unpublished: "Unpublished",
  archived: "Archived",
};

function CatalogActivity({ activity }: { activity: OwnerDashboard["activity"] }) {
  const max = Math.max(1, ...activity.map((day) => day.productsAdded));
  const total = activity.reduce((count, day) => count + day.productsAdded, 0);
  return <section className={styles.panel} aria-labelledby="workshop-activity">
    <div className={styles.panelHeading}>
      <div>
        <h2 id="workshop-activity">Catalogue activity</h2>
        <p>Products added over the last 7 days · India time</p>
      </div>
      <p className={styles.activityTotal}><strong>{number.format(total)}</strong> added</p>
    </div>
    <ol className={styles.chart} role="list">
      {activity.map(({ date, productsAdded }) => {
        const day = new Date(date);
        const value = number.format(productsAdded);
        return <li key={date} className={styles.chartDay}>
          <div className={styles.chartTrack} aria-hidden="true">
            <div className={styles.chartBar} style={{ height: `${productsAdded / max * 100}%` }}>
              <span className={styles.chartValue}>{value}</span>
            </div>
          </div>
          <time dateTime={date} aria-hidden="true">{shortDate.format(day)}</time>
          <span className="sr-only">{longDate.format(day)}: {value} {productsAdded === 1 ? "product" : "products"} added</span>
        </li>;
      })}
    </ol>
  </section>;
}

function InventorySummary({ inventory }: { inventory: OwnerDashboard["inventory"] }) {
  const items = [
    { label: "Published parts", value: inventory.published, scope: "Visible to customers" },
    { label: "Units on shelf", value: inventory.shelfUnits, scope: "Across published parts" },
    { label: "Low stock", value: inventory.lowStock, scope: "Stocked parts with 1–5 units" },
    { label: "Out of stock", value: inventory.outOfStock, scope: "Stocked parts with no units" },
    { label: "Made to order", value: inventory.madeToOrder, scope: "Published parts" },
  ];
  return <section className={styles.inventory} aria-labelledby="workshop-inventory">
    <h2 id="workshop-inventory">Inventory at a glance</h2>
    <dl className={styles.metrics}>
      {items.map(({ label, value, scope }) => <div key={label} className={styles.metric}>
        <dt>{label}</dt>
        <dd><strong>{number.format(value)}</strong><span>{scope}</span></dd>
      </div>)}
    </dl>
  </section>;
}

function RecentProducts({ products }: { products: OwnerDashboard["recentProducts"] }) {
  return <section className={styles.panel} aria-labelledby="workshop-products">
    <div className={styles.panelHeading}>
      <div>
        <h2 id="workshop-products">Recently added products</h2>
        <p>Catalogue status and shelf stock</p>
      </div>
    </div>
    {products.length ? <div className={styles.tableContainer}>
      <table className={styles.products}>
        <thead><tr><th scope="col">Product</th><th scope="col">Status</th><th scope="col">Shelf stock</th></tr></thead>
        <tbody>
          {products.map((product, index) => <tr key={product.slug ?? `${product.name}-${index}`}>
            <th scope="row">
              {product.slug && product.publicationState === "published"
                ? <Link href={`/products/${product.slug}`}>{product.name}</Link> : product.name}
            </th>
            <td>
              <span className={styles.productState}>{publicationLabels[product.publicationState] ?? "Unknown"}</span>
              {product.availability && <small>{availabilityLabels[product.availability] ?? "Unknown availability"}</small>}
            </td>
            <td>{number.format(product.stock)}</td>
          </tr>)}
        </tbody>
      </table>
    </div> : <p className={styles.empty}>No products yet. Add a part to start your catalogue.</p>}
  </section>;
}

function SalesMetrics({ data }: { data: OwnerDashboard }) {
  const { sales, inventory } = data;
  const items = [
    { label: "Gross paid sales", detail: "All time", value: sales.status === "ready" ? formatPaise(sales.totalRevenuePaise) : null },
    { label: "Paid orders", detail: "All time", value: sales.status === "ready" ? number.format(sales.paidOrdersCount) : null },
    { label: "Awaiting fulfillment", detail: "Needs workshop attention",
      value: sales.status === "ready" ? number.format(sales.awaitingFulfillmentCount) : null,
      highlight: sales.status === "ready" && sales.awaitingFulfillmentCount > 0 },
    { label: "Low-stock parts", detail: "0–5 available shelf units",
      value: number.format(sales.status === "ready" ? sales.lowStockCount : inventory.lowStock + inventory.outOfStock) },
  ];
  return <section aria-label="Workshop totals"><dl className={`${styles.metrics} ${styles.kpis}`}>
    {items.map(({ label, detail, value, highlight }) => <div className={styles.metric} data-highlight={highlight} key={label}>
      <dt>{label}</dt><dd><strong>{value ?? "—"}</strong><span>{value === null ? "Unavailable" : detail}</span></dd>
    </div>)}
  </dl></section>;
}

function RecentOrders({ orders, ready }: { orders: OwnerDashboard["recentOrders"]; ready: boolean }) {
  return <section className={styles.panel} aria-labelledby="workshop-orders">
    <div className={styles.panelHeading}><h2 id="workshop-orders">Recent orders</h2><Link className="shopping-back" href="/admin/orders">All orders</Link></div>
    {orders.length ? <ul className="owner-queue">
      {orders.map((order) => <li key={order.id}>
        <div><Link className="order-link" href={ownerOrderHref(order.id)}>Order <span aria-hidden="true">…{order.id.slice(-6)}</span><span className="sr-only">{order.id}</span></Link>
          <p className="field-help">{[order.customerName, order.city, `${order.itemCount} ${order.itemCount === 1 ? "item" : "items"}`, placedDate.format(new Date(order.createdAt))].filter(Boolean).join(" · ")}</p></div>
        <div className="owner-order-states">
          <span className="order-status" data-status={order.status}>{orderStatusLabel[order.status]}</span>
          <span className="order-status" data-fulfillment={order.fulfillmentStatus}>{fulfillmentLabel[order.fulfillmentStatus]}</span>
          <strong>{formatPaise(order.totalPaise)}</strong>
        </div>
      </li>)}
    </ul> : <p className={styles.empty}>{ready ? "No recent orders." : "The recent orders queue is unavailable."}</p>}
  </section>;
}

export function WorkshopDashboard({ data: initialData }: { data: OwnerDashboard | null }) {
  const [refreshed, setRefreshed] = useState<OwnerDashboard>();
  const data = refreshed ?? initialData;
  async function refreshProducts(signal: AbortSignal) {
    const dashboard = await ownerRequest("owner.dashboard", ownerDashboardPath, parseDashboard, signal);
    if (!signal.aborted) setRefreshed(dashboard);
    return dashboard.lowStockProducts;
  }
  function updateProduct(product: StockProduct) {
    setRefreshed((previous) => {
      const dashboard = previous ?? initialData;
      if (!dashboard) return undefined;
      return { ...dashboard, lowStockProducts: dashboard.lowStockProducts.flatMap((entry) =>
        entry.id !== product.id ? [entry] : product.stock <= 5 ? [product] : []) };
    });
  }

  return <div className={`workshop ${styles.dashboard}`}>
    <div className={styles.header}>
      <div>
        <p className={styles.kicker}>Workshop</p>
        <h1>Dashboard</h1>
        <nav className={styles.links} aria-label="Workshop shortcuts">
          <Link href="/admin/products">Products and photos</Link>
          <Link href="/catalog">Public catalogue</Link>
          <Link href="/admin/orders">Orders and fulfillment</Link>
          <Link href="/admin/enquiries">Enquiries and quotes</Link>
          <Link href="/admin/custom-orders">Production board</Link>
          <Link href="/admin/invoices">Invoices</Link>
          <Link href="/admin/after-sales">After-sales</Link>
          <Link href="/admin/refunds">Refunds</Link>
          <Link href="/admin/reviews">Reviews</Link>
          <Link href="/admin/coupons">Coupons</Link>
          <Link href="/admin/reports">Reports</Link>
          <Link href="/admin/site-content">Site content</Link>
          <Link href="/admin/settings/shipping">Shipping settings</Link>
          <Link href="/account">My profile</Link>
          <LogoutButton />
        </nav>
      </div>
      <Link className="primary-link" href="/admin/products/new">Add product</Link>
    </div>
    {data ? <>
      <SalesMetrics data={data} />
      <div className={styles.overview}>
        <RecentOrders orders={data.recentOrders} ready={data.sales.status === "ready"} />
        <section className={styles.panel} aria-labelledby="workshop-low-stock">
          <div className={styles.panelHeading}><h2 id="workshop-low-stock">Low-stock inventory</h2></div>
          {data.sales.status === "ready" || data.lowStockProducts.length > 0
            ? <WorkshopStock products={data.lowStockProducts} refreshProducts={refreshProducts} updateProduct={updateProduct} />
            : <p className={styles.empty}>The low-stock queue is unavailable.</p>}
        </section>
      </div>
      <section className={styles.panel} aria-labelledby="workshop-sales">
        <div className={styles.panelHeading}><div><h2 id="workshop-sales">Gross paid sales</h2><p>Daily revenue · India time</p></div></div>
        {data.sales.status === "ready" || data.salesSeries.length ? <WorkshopSalesChart series={data.salesSeries} />
          : <p className={styles.empty}>Sales data is unavailable. Catalogue inventory and activity are still shown below.</p>}
      </section>
      <InventorySummary inventory={data.inventory} />
      <CatalogActivity activity={data.activity} />
      <RecentProducts products={data.recentProducts} />
    </> : <section className={styles.panel} aria-labelledby="workshop-unavailable">
      <h2 id="workshop-unavailable">Dashboard data unavailable</h2>
      <p className={styles.empty}>Try the dashboard again in a moment. Product publishing is available from Add product.</p>
      <form className={styles.retry} action="/admin"><button className="auth-secondary" type="submit">Reload dashboard data</button></form>
    </section>}
  </div>;
}
