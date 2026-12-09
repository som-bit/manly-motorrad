import { EnquiryDetail } from "@/features/custom-orders/enquiry-detail";
import { readMyCustomOrders, readMyEnquiry } from "@/lib/api/customer-server";
import { isOrderId } from "@/lib/storefront-validation";

export const metadata = { title: "Enquiry | Manly Motorrad", referrer: "no-referrer" as const };

export default async function EnquiryPage({ params, searchParams }: {
  params: Promise<{ enquiryId: string }>; searchParams: Promise<{ sent?: string | string[] }>;
}) {
  const [{ enquiryId }, { sent }] = await Promise.all([params, searchParams]);
  const id = isOrderId(enquiryId) ? enquiryId : undefined;
  const [enquiry, customOrders] = id ? await Promise.all([readMyEnquiry(id), readMyCustomOrders()]) : [undefined, undefined];
  return <EnquiryDetail key={enquiryId} id={id} justSent={sent === "1"} initial={{ enquiry, customOrders }} />;
}
