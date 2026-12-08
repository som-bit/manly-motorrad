import { CustomerEnquiries } from "@/features/custom-orders/customer-enquiries";
import { readMyCustomOrders, readMyEnquiries } from "@/lib/api/customer-server";

export const metadata = { title: "My enquiries | Manly Motorrad" };

export default async function EnquiriesPage() {
  const [initialCustomOrders, initialEnquiries] = await Promise.all([readMyCustomOrders(), readMyEnquiries()]);
  return <CustomerEnquiries initialCustomOrders={initialCustomOrders} initialEnquiries={initialEnquiries} />;
}
