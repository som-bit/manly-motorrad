import { WorkCustomer, WorkPage } from "@/components/customer-enquiries";
import { EnquiryForm } from "@/components/enquiry-form";

export const metadata = { title: "New enquiry | Manly Motorrad" };

export default function NewEnquiryPage() {
  return <WorkPage title="Request a custom part" back={{ href: "/enquiries", label: "Back to My enquiries" }}>
    <p className="work-intro">Tell us about your motorcycle and the part you want. The workshop replies with a written quote: specification, price, lead time and payment terms.</p>
    <WorkCustomer next="/enquiries/new"><EnquiryForm /></WorkCustomer>
  </WorkPage>;
}
