import { CustomerEnquiries } from "@/features/custom-orders/customer-enquiries";
import { readMyCustomOrders, readMyEnquiries } from "@/lib/api/customer-server";
import { noIndex } from "@/lib/site";

export const metadata = { title: "My enquiries", robots: noIndex };

export default async function EnquiriesPage() {
  const [initialCustomOrders, initialEnquiries] = await Promise.all([readMyCustomOrders(), readMyEnquiries()]);
  return <CustomerEnquiries initialCustomOrders={initialCustomOrders} initialEnquiries={initialEnquiries} />;
}
