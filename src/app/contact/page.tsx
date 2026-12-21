import type { Metadata } from "next";
import { PolicyPage } from "@/features/policies/policy-page";
import { business } from "@/data/business";
import { readStoreContact } from "@/lib/api/store-settings";
import { socialNetworks } from "@/lib/api/site-content";
import { readSiteContent } from "@/lib/api/site-content-server";
import { contactDetails } from "@/lib/contact";

export const metadata: Metadata = { title: "Contact", description: "How to reach Manly Motorrad about orders, fitment and custom parts.", alternates: { canonical: "/contact" } };

const socialLabels = { instagram: "Instagram", youtube: "YouTube", facebook: "Facebook" } as const;

export default async function ContactPage() {
  const [store, content] = await Promise.all([readStoreContact(), readSiteContent()]);
  const { email, phoneDisplay, phoneTel, whatsappUrl, address } = contactDetails(content, store);
  const social = socialNetworks.flatMap((network) => (content?.social[network] ? [{ network, href: content.social[network] as string }] : []));
  return <PolicyPage policy={{ title: "Contact", intro: "Questions about fitment, an order or a custom part? Write to us and we reply as soon as we can." }}>
    <dl className="cart-summary-details">
      <div><dt>Email</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>
      <div><dt>Phone</dt><dd><a href={`tel:${phoneTel}`}>{phoneDisplay}</a></dd></div>
      <div><dt>WhatsApp</dt><dd><a href={whatsappUrl} rel="noopener noreferrer" target="_blank">{phoneDisplay}</a></dd></div>
      <div><dt>Address</dt><dd>{address}</dd></div>
      <div><dt>GST</dt><dd>{business.gstNote}</dd></div>
      {social.map(({ network, href }) => <div key={network}><dt>{socialLabels[network]}</dt>
        <dd><a href={href} rel="noopener noreferrer" target="_blank">{href.replace(/^https:\/\/(www\.)?/, "")}</a></dd></div>)}
    </dl>
  </PolicyPage>;
}
