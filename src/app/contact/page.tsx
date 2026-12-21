import type { Metadata } from "next";
import { PolicyPage } from "@/features/policies/policy-page";
import { business } from "@/data/business";
import { readStoreContact } from "@/lib/api/store-settings";

export const metadata: Metadata = { title: "Contact", description: "How to reach Manly Motorrad about orders, fitment and custom parts." };

export default async function ContactPage() {
  const contact = await readStoreContact();
  const email = contact?.supportEmail ?? business.supportEmail;
  return <PolicyPage policy={{ title: "Contact", intro: "Questions about fitment, an order or a custom part? Write to us and we reply as soon as we can." }}>
    <dl className="cart-summary-details">
      <div><dt>Email</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>
      <div><dt>Phone</dt><dd><a href={`tel:${business.phoneTel}`}>{business.phoneDisplay}</a></dd></div>
      <div><dt>WhatsApp</dt><dd><a href={business.whatsappUrl} rel="noopener noreferrer" target="_blank">{business.phoneDisplay}</a></dd></div>
      <div><dt>Workshop</dt><dd>{business.address}</dd></div>
      <div><dt>GST</dt><dd>{business.gstNote}</dd></div>
    </dl>
  </PolicyPage>;
}
