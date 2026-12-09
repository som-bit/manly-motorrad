import { LoadingRows } from "@/components/storefront-state";

// Covers /custom-orders/[customOrderId] while the server reads the order.
export default function CustomOrderLoading() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Custom work</p><h1>Custom order</h1></header>
    <LoadingRows label="Loading your custom order" variant="cart" count={1} />
  </main>;
}
