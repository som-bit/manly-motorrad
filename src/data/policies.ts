// Policy copy. Have the final wording reviewed before launch.

import { business } from "./business";

export type PolicySection = { heading: string; body: string[] };
export type Policy = { slug: string; title: string; description: string; intro: string; sections: PolicySection[] };

export const policies = {
  terms: {
    slug: "terms", title: "Terms of service",
    description: "The terms for ordering carbon fibre parts from Manly Motorrad.",
    intro: "These terms apply when you browse, order or send an enquiry through this site. Effective 21 December 2026.",
    sections: [
      { heading: "Who we are", body: [`Manly Motorrad is run by Manly Motorrad, ${business.address}. ${business.gstNote}.`] },
      { heading: "Orders and prices", body: [
        "All prices are in Indian rupees (INR) and include applicable tax unless the order summary says otherwise. The total you pay is the total shown at checkout.",
        "An order is confirmed when payment succeeds. We may cancel and refund an order if a part cannot be supplied.",
        "All sales are final. We do not accept returns or exchanges in any case. The only refund is a full refund when a shipment never reaches you; see the refund policy.",
      ] },
      { heading: "Fitment", body: ["Parts are cut for specific motorcycles. Check the fitment on the product page and tell us your bike’s year and variant if you are unsure. We would rather check than guess."] },
      { heading: "Custom parts", body: ["A custom part starts with an enquiry and a written quote. It is made to order after you accept the quote and pay the advance, and it is final: no returns, exchanges or refunds, except for a parcel that never arrives."] },
      { heading: "Your account", body: ["Keep your password private. You are responsible for activity on your account. Tell us if you think someone else has used it."] },
      { heading: "Photos and content", body: ["Product photos and descriptions are supplied by Manly Motorrad. Photos you send with an enquiry stay yours; you allow us to use them to quote and build your part."] },
      { heading: "Liability", body: ["Carbon fibre parts are accessories. Fit them as instructed and have structural or safety-critical fitting done by a qualified mechanic. To the extent the law allows, our liability is limited to the price you paid for the part."] },
      { heading: "Governing law", body: ["These terms are governed by the laws of India. Courts at Basirhat, West Bengal have jurisdiction."] },
      { heading: "Contact", body: ["Questions about these terms: see the contact page."] },
    ],
  },
  privacy: {
    slug: "privacy", title: "Privacy policy",
    description: "What Manly Motorrad collects, why, and how you can control it.",
    intro: "This explains what we collect and why. Effective 21 December 2026.",
    sections: [
      { heading: "What we collect", body: [
        "Account details: name, email, username and mobile number. Delivery details: the addresses you save. Orders and enquiries: what you buy or ask us to build, and any photos you upload.",
        "Payments are handled by Razorpay. We never see or store your card or UPI details.",
      ] },
      { heading: "Why we use it", body: ["To take and deliver your orders, quote and build custom parts, send receipts and invoices, and answer your questions."] },
      { heading: "WhatsApp updates", body: ["We message you on WhatsApp about orders and builds only if you tick the opt-in box. It uses the mobile number on your profile. Untick it on your account page at any time. Changing your number ends the opt-in until you tick it again."] },
      { heading: "Cookies", body: ["We use one sign-in cookie to keep you signed in and one to keep a cart before you sign in. We do not use advertising cookies."] },
      { heading: "Sharing", body: ["We share what is needed with our couriers (name, address, phone), our payment provider and our messaging provider. We do not sell your data."] },
      { heading: "Keeping and deleting", body: ["We keep order and invoice records as long as tax law requires. Write to us to correct or delete your account data."] },
      { heading: "Grievances", body: [`Grievance officer: Gourab Dutta, ${business.supportEmail}.`] },
    ],
  },
  refund: {
    slug: "refund-policy", title: "Refund policy",
    description: "No returns or exchanges. A full refund only if your parcel never reaches you.",
    intro: "Effective 21 December 2026. Please read this before you order.",
    sections: [
      { heading: "No returns or exchanges", body: [
        "Manly Motorrad does not accept returns or exchanges in any case. Every sale is final, for catalogue and made-to-order parts alike.",
        "Check the fitment and details on the product page before you pay, and write to us first if you are unsure.",
      ] },
      { heading: "The one refund: a parcel that never arrives", body: [
        "If your shipment is lost or never reaches you, we refund the full amount you paid, including shipping, once the courier confirms it was not delivered.",
        `Contact us on WhatsApp (${business.phoneDisplay}) or at ${business.supportEmail} with your order number. We raise it with the courier and tell you the outcome.`,
      ] },
      { heading: "Refund timing", body: ["An approved refund goes back to your original payment method within 5 to 7 working days."] },
      { heading: "Made-to-order parts", body: ["Custom parts are made for your bike after you accept the quote and pay the advance. They are final, and the advance and balance are not refundable, other than for a parcel that never arrives."] },
      { heading: "Unpaid orders", body: ["An order that is still awaiting payment can be cancelled from My orders. No money has been taken, so there is nothing to refund."] },
    ],
  },
  shipping: {
    slug: "shipping-policy", title: "Shipping policy",
    description: "Where we deliver, dispatch times and made-to-order lead times.",
    intro: "Effective 21 December 2026.",
    sections: [
      { heading: "Where we deliver", body: ["We deliver within India only. Checkout tells you if we cannot reach your PIN code."] },
      { heading: "Catalogue parts", body: ["In-stock parts are dispatched within 5 working days of payment. You get the courier and tracking number on your order page as soon as it ships."] },
      { heading: "Made-to-order parts", body: [
        "Each product page shows its lead time, and a custom quote states the lead time for your part. The clock starts when the advance is paid.",
        "The balance is paid before dispatch. We send the tracking number when the part ships.",
      ] },
      { heading: "Shipping charges", body: ["Shipping is calculated from your delivery PIN code and shown in the checkout total before you pay."] },
      { heading: "Parcel not received", body: [`If your order is marked shipped but has not reached you, contact us on WhatsApp (${business.phoneDisplay}) or at ${business.supportEmail}. A parcel that never arrives is refunded in full once the courier confirms it; see the refund policy.`] },
    ],
  },
} satisfies Record<string, Policy>;
