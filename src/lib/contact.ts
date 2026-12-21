import { business } from "@/data/business";
import type { StoreContact } from "@/lib/api/store-settings";
import type { SiteContentData } from "@/lib/api/site-content";

/** Contact details to show: the owner's site content first, then store settings (email), then the built-in business facts. */
export function contactDetails(content: SiteContentData | null, store: StoreContact | null) {
  const phone = content?.contact.phone ?? null;
  const digits = phone ? phone.replace(/\D/g, "") : null;
  return {
    email: content?.contact.email ?? store?.supportEmail ?? business.supportEmail,
    phoneDisplay: phone ?? business.phoneDisplay,
    phoneTel: digits ? `+${digits}` : business.phoneTel,
    whatsappUrl: digits ? `https://wa.me/${digits}` : business.whatsappUrl,
    address: content?.contact.address ?? business.address,
  };
}
