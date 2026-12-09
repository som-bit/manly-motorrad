import { flag, moment, oneOf, optionalText, page, record, recordId, text, whole } from "@/lib/api/owner-parse";

export const ownerReviewsPath = "/api/owner/reviews";

function review(value: unknown) {
  const row = record(value);
  const product = record(row.product);
  const reply = row.ownerReply == null ? null : record(row.ownerReply);
  const rating = whole(row.rating);
  if (rating < 1 || rating > 5) throw new Error("Invalid rating");
  return {
    id: recordId(row.id), authorName: optionalText(row.authorName), rating, comment: optionalText(row.comment),
    verifiedPurchase: flag(row.verifiedPurchase), status: oneOf(["published", "hidden"] as const, row.status),
    ownerReply: reply && { text: text(reply.text), repliedAt: moment(reply.repliedAt) },
    createdAt: moment(row.createdAt), updatedAt: moment(row.updatedAt),
    product: { id: recordId(product.id), name: text(product.name), slug: text(product.slug) },
  };
}
export type OwnerReview = ReturnType<typeof review>;
export const parseOwnerReviews = (value: unknown) => page(value, "reviews", review);
export const parseOwnerReview = (value: unknown) => review(record(value).review);
