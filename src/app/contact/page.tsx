import type { Metadata } from "next";
import { PolicyPage } from "@/features/policies/policy-page";
import { siteContent } from "@/data/site-content";
import { readStoreContact } from "@/lib/api/store-settings";

export const metadata: Metadata = { title: "Contact", description: "How to reach Manly Motorrad about orders, fitment and custom parts." };

export default async function ContactPage() {
  const contact = await readStoreContact();
  return <PolicyPage policy={{ title: "Contact", intro: "Questions about fitment, an order or a custom part? Write to us and we reply within [SUPPORT REPLY TIME]." }}>
    <dl className="cart-summary-details">
      <div><dt>Email</dt><dd>{contact?.supportEmail ? <a href={`mailto:${contact.supportEmail}`}>{contact.supportEmail}</a> : "[SUPPORT EMAIL]"}</dd></div>
      <div><dt>WhatsApp</dt><dd>{contact?.whatsappNumber ?? "[SUPPORT PHONE]"}</dd></div>
      <div><dt>Workshop</dt><dd>[BUSINESS ADDRESS], {siteContent.footer.location}</dd></div>
      <div><dt>GSTIN</dt><dd>{siteContent.footer.gstin ?? "[GSTIN]"}</dd></div>
    </dl>
  </PolicyPage>;
}
