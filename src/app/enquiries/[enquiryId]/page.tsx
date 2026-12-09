import { EnquiryDetail } from "@/features/custom-orders/enquiry-detail";
import { readMyCustomOrders, readMyEnquiry } from "@/lib/api/customer-server";
import { isOrderId } from "@/lib/storefront-validation";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Enquiry", referrer: "no-referrer" as const, robots: noIndex };

export default async function EnquiryPage({ params, searchParams }: {
  params: Promise<{ enquiryId: string }>; searchParams: Promise<{ sent?: string | string[] }>;
}) {
  const [{ enquiryId }, { sent }] = await Promise.all([params, searchParams]);
  const id = isOrderId(enquiryId) ? enquiryId : undefined;
  const [enquiry, customOrders] = id ? await Promise.all([readMyEnquiry(id), readMyCustomOrders()]) : [undefined, undefined];
  return <EnquiryDetail key={enquiryId} id={id} justSent={sent === "1"} initial={{ enquiry, customOrders }} />;
}
