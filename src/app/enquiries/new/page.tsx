import { WorkCustomer, WorkPage } from "@/features/custom-orders/customer-enquiries";
import { EnquiryForm } from "@/features/custom-orders/enquiry-form";
import { noIndex } from "@/lib/site";

export const metadata = { title: "New enquiry", robots: noIndex };

export default function NewEnquiryPage() {
  return <WorkPage title="Request a custom part" back={{ href: "/enquiries", label: "Back to My enquiries" }}>
    <p className="work-intro">Tell us the bike and the part. We reply with a written quote: spec, price, lead time and payment terms, usually within 3 to 5 working days.</p>
    <WorkCustomer next="/enquiries/new"><EnquiryForm /></WorkCustomer>
  </WorkPage>;
}
