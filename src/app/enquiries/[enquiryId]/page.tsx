import { EnquiryDetail } from "@/components/enquiry-detail";
import { isOrderId } from "@/lib/storefront-validation";

export const metadata = { title: "Enquiry | Manly Motorrad", referrer: "no-referrer" as const };

export default async function EnquiryPage({ params, searchParams }: {
  params: Promise<{ enquiryId: string }>; searchParams: Promise<{ sent?: string | string[] }>;
}) {
  const [{ enquiryId }, { sent }] = await Promise.all([params, searchParams]);
  return <EnquiryDetail key={enquiryId} id={isOrderId(enquiryId) ? enquiryId : undefined} justSent={sent === "1"} />;
}
