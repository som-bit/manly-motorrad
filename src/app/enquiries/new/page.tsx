import { WorkCustomer, WorkPage } from "@/components/customer-enquiries";
import { EnquiryForm } from "@/components/enquiry-form";

export const metadata = { title: "New enquiry | Manly Motorrad" };

export default function NewEnquiryPage() {
  return <WorkPage title="Request a custom part" back={{ href: "/enquiries", label: "Back to My enquiries" }}>
    <p className="work-intro">Tell us the bike and the part. We reply with a written quote: spec, price, lead time and payment terms, usually within [QUOTE TURNAROUND DAYS] working days.</p>
    <WorkCustomer next="/enquiries/new"><EnquiryForm /></WorkCustomer>
  </WorkPage>;
}
