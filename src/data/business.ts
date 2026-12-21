// Fixed business facts shown on the contact page, footer and policies.
// The owner's store settings (email, WhatsApp number) take precedence on screen when they are set.

export const business = {
  supportEmail: "manlymotorrad@gmail.com",
  phoneDisplay: "+91 70477 24530",
  phoneTel: "+917047724530",
  whatsappUrl: "https://wa.me/917047724530",
  address: "Basirhat, North 24 Parganas, West Bengal 743411, India",
  /** Not GST registered yet. Do not put a number here until one is issued. */
  gstNote: "GST registration in progress",
  returnWindowDays: 7,
} as const;
