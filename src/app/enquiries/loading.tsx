import { LoadingRows } from "@/components/storefront-state";

// Covers /enquiries and its detail and new pages while the server reads the customer's enquiries.
export default function EnquiriesLoading() {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Custom work</p><h1>My enquiries</h1></header>
    <LoadingRows label="Loading your enquiries" variant="cart" />
  </main>;
}
