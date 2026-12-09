import { LoadingRows } from "@/components/storefront-state";

// Covers /orders and /orders/[orderId] while the server reads the customer's orders.
export default function OrdersLoading() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Your account</p><h1>My Orders</h1></header>
    <LoadingRows label="Loading your orders" variant="cart" />
  </main>;
}
