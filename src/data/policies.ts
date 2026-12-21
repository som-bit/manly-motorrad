// Policy copy. Square-bracket tokens such as [EFFECTIVE DATE] are placeholders the owner fills in
// (listed in docs/launch-progress.md). Have the final wording reviewed before launch.

import { business } from "./business";

export type PolicySection = { heading: string; body: string[] };
export type Policy = { slug: string; title: string; description: string; intro: string; sections: PolicySection[] };

export const policies = {
  terms: {
    slug: "terms", title: "Terms of service",
    description: "The terms for ordering carbon fibre parts from Manly Motorrad.",
    intro: "These terms apply when you browse, order or send an enquiry through this site. Effective [EFFECTIVE DATE].",
    sections: [
      { heading: "Who we are", body: [`Manly Motorrad is run by [LEGAL BUSINESS NAME], ${business.address}. ${business.gstNote}.`] },
      { heading: "Orders and prices", body: [
        "All prices are in Indian rupees (INR) and include applicable tax unless the order summary says otherwise. The total you pay is the total shown at checkout.",
        "An order is confirmed when payment succeeds. We may cancel and refund an order if a part cannot be supplied.",
      ] },
      { heading: "Fitment", body: ["Parts are cut for specific motorcycles. Check the fitment on the product page and tell us your bike’s year and variant if you are unsure. We would rather check than guess."] },
      { heading: "Custom parts", body: ["A custom part starts with an enquiry and a written quote. It is made to order after you accept the quote and pay the advance, and the refund policy for made-to-order parts applies."] },
      { heading: "Your account", body: ["Keep your password private. You are responsible for activity on your account. Tell us if you think someone else has used it."] },
      { heading: "Photos and content", body: ["Product photos and descriptions are supplied by Manly Motorrad. Photos you send with an enquiry stay yours; you allow us to use them to quote and build your part."] },
      { heading: "Liability", body: ["Carbon fibre parts are accessories. Fit them as instructed and have structural or safety-critical fitting done by a qualified mechanic. To the extent the law allows, our liability is limited to the price you paid for the part."] },
      { heading: "Governing law", body: ["These terms are governed by the laws of India. Courts at [JURISDICTION CITY] have jurisdiction."] },
      { heading: "Contact", body: ["Questions about these terms: see the contact page."] },
    ],
  },
  privacy: {
    slug: "privacy", title: "Privacy policy",
    description: "What Manly Motorrad collects, why, and how you can control it.",
    intro: "This explains what we collect and why. Effective [EFFECTIVE DATE].",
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
      { heading: "Grievances", body: [`Grievance officer: [GRIEVANCE OFFICER NAME], ${business.supportEmail}.`] },
    ],
  },
  refund: {
    slug: "refund-policy", title: "Refund policy",
    description: "Returns, cancellations and refunds for catalogue and made-to-order parts.",
    intro: "Effective [EFFECTIVE DATE].",
    sections: [
      { heading: "Refund timing", body: ["Approved refunds go back to your original payment method within 5 to 7 working days of approval."] },
      { heading: "Returns", body: [
        `You can return a part within ${business.returnWindowDays} days of delivery if it was damaged in transit, is the wrong item, is defective or has a fitment issue.`,
        "Raise the return from My orders. Photos are required, and the part must go back in its proper original packaging.",
        "Return shipping is paid by Manly Motorrad. You do not pay to send a part back.",
      ] },
      { heading: "What we do after a return", body: ["Once we receive and check the part, we repair, replace or refund it. Refunds follow the timing above."] },
      { heading: "Parts that cannot be returned", body: ["Custom and made-to-order parts are not returnable."] },
      { heading: "Made-to-order parts", body: [
        "Custom parts are made to order for your bike and are not returnable.",
        "If a custom part has a defect or does not match the accepted quote, contact us and we will remake it or refund it.",
        "Before production starts you can cancel; the advance is refunded in line with the stage the order has reached.",
      ] },
      { heading: "Cancelling an unpaid order", body: ["An order awaiting payment can be cancelled from My orders at no cost."] },
      { heading: "How to ask", body: [`Open the order in My orders and start a request, or write to ${business.supportEmail}.`] },
    ],
  },
  shipping: {
    slug: "shipping-policy", title: "Shipping policy",
    description: "Where we deliver, dispatch times and made-to-order lead times.",
    intro: "Effective [EFFECTIVE DATE].",
    sections: [
      { heading: "Where we deliver", body: ["We deliver within India only. Checkout tells you if we cannot reach your PIN code."] },
      { heading: "Catalogue parts", body: ["In-stock parts are dispatched within [READY-STOCK DISPATCH DAYS] working days of payment. You get the courier and tracking number on your order page as soon as it ships."] },
      { heading: "Made-to-order parts", body: [
        "Each product page shows its lead time, and a custom quote states the lead time for your part. The clock starts when the advance is paid.",
        "The balance is paid before dispatch. We send the tracking number when the part ships.",
      ] },
      { heading: "Shipping charges", body: ["Shipping is calculated from your delivery PIN code and shown in the checkout total before you pay."] },
      { heading: "Damaged in transit", body: [`Record a video when you open the parcel and raise a request from My orders within ${business.returnWindowDays} days.`] },
    ],
  },
} satisfies Record<string, Policy>;
