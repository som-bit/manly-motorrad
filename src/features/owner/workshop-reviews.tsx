"use client";

import Link from "next/link";
import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { useOwnerAction, useOwnerList } from "@/features/owner/use-owner-action";
import { workshopDate } from "@/features/owner/owner-format";
import { hasOwnerConflict } from "@/lib/api/owner";
import { ownerReviewsPath, parseOwnerReview, parseOwnerReviews, type OwnerReview } from "@/lib/api/owner-reviews";

/** Review moderation: hide or publish a review, and reply to it. Hidden reviews leave the public page and its rating. */
export function WorkshopReviews() {
  const [status, setStatus] = useState("");
  const [rating, setRating] = useState("");
  const [verified, setVerified] = useState("");
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (rating) params.set("rating", rating);
  if (verified) params.set("verified", verified);
  const { items, nextCursor, error, busy, loadMore, retry, setItems } = useOwnerList("owner.reviews.list", ownerReviewsPath, params.toString(), parseOwnerReviews);
  const [message, setMessage] = useState("");
  if (error?.status === 403) return <AccessDenied />;
  return <>
    <div className="owner-filters customer-surface">
      <label>Visibility<NativeSelect value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All reviews</option><option value="published">Published</option><option value="hidden">Hidden</option></NativeSelect></label>
      <label>Rating<NativeSelect value={rating} onChange={(event) => setRating(event.target.value)}>
        <option value="">Any rating</option>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</NativeSelect></label>
      <label>Purchase<NativeSelect value={verified} onChange={(event) => setVerified(event.target.value)}>
        <option value="">Any</option><option value="true">Verified purchase</option><option value="false">Not verified</option></NativeSelect></label>
    </div>
    <ActionConfirmation message={message} />
    <section className="customer-surface owner-order-results" aria-label="Reviews">
      {!items && !error && <LoadingRows label="Loading reviews" variant="review" />}
      <ApiFeedback error={error} next="/admin/reviews" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">{items.map((review) => <ReviewRow key={review.id} review={review}
        onChanged={(next, done) => { setItems((rows) => rows?.map((row) => (row.id === next.id ? next : row))); setMessage(done); }} />)}</ul>
        : <p>No reviews match these filters.</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    </section>
  </>;
}

function ReviewRow({ review, onChanged }: { review: OwnerReview; onChanged: (review: OwnerReview, message: string) => void }) {
  const action = useOwnerAction("We couldn’t update that review. Try again.");
  const [reply, setReply] = useState(review.ownerReply?.text ?? "");
  async function patch(body: object, done: string) {
    const next = await action.run("owner.reviews.moderate", ownerReviewsPath + "/" + review.id, "PATCH", body, parseOwnerReview);
    if (next) onChanged(next, done);
  }
  const deletedByAuthor = hasOwnerConflict(action.error, "review_deleted_by_author");
  const hidden = review.status === "hidden";
  return <li>
    <div>
      <p><strong>{"★".repeat(review.rating)}<span className="sr-only">{review.rating} out of 5</span></strong> · <Link className="order-link" href={"/products/" + review.product.slug}>{review.product.name}</Link></p>
      <p className="field-help">{[review.authorName ?? "Customer", review.verifiedPurchase ? "Verified purchase" : "Not verified", workshopDate(review.createdAt)].join(" · ")}</p>
      {review.comment && <p>{review.comment}</p>}
      {deletedByAuthor ? <p className="form-error" role="alert">The author deleted this review, so it can’t be published again.</p> : <ApiFeedback error={action.error} />}
      <Field>
        <FieldLabel htmlFor={`reply-${review.id}`}>Your public reply</FieldLabel>
        <textarea id={`reply-${review.id}`} rows={2} maxLength={1000} value={reply} readOnly={action.busy} onChange={(event) => setReply(event.currentTarget.value)} />
      </Field>
      <div className="storefront-actions">
        <Button variant="outline" disabled={action.busy || !reply.trim() || reply.trim() === review.ownerReply?.text} onClick={() => { void patch({ reply: reply.trim() }, "Reply saved."); }}>Save reply</Button>
        {review.ownerReply && <Button variant="ghost" disabled={action.busy} onClick={() => { setReply(""); void patch({ reply: null }, "Reply removed."); }}>Remove reply</Button>}
      </div>
    </div>
    <div className="owner-order-states">
      <span className="order-status" data-status={review.status}>{hidden ? "Hidden" : "Published"}</span>
      <Button variant={hidden ? "default" : "outline"} disabled={action.busy} onClick={() => { void patch({ status: hidden ? "published" : "hidden" }, hidden ? "Review published." : "Review hidden from the public page."); }}>
        {hidden ? "Publish" : "Hide"}</Button>
    </div>
  </li>;
}
