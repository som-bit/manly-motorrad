"use client";

import { LoadingRows } from "@/components/storefront-state";
import { useRef, useState, type FormEvent } from "react";
import { ActionConfirmation, ApiFeedback, CustomerOnly, fieldError, useCustomerResource } from "@/components/customer-resource";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldMessage } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { parseOwnReview, parsePublicReviews } from "@/lib/customer-api";

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export function ProductReviews({ slug, next }: { slug: string; next: string }) {
  const [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const resource = useCustomerResource(
    "catalog.review.list", "/api/catalog/products/" + slug + "/reviews?page=" + page + "&limit=10", parsePublicReviews,
  );
  const data = resource.data;
  const currentPage = data?.pagination.page ?? page;
  const totalPages = data?.pagination.totalPages ?? 0;

  function goTo(nextPage: number) {
    setPage(nextPage);
    heading.current?.focus();
  }

  function refresh() {
    setPage(1);
    resource.refresh();
  }

  return <section id="reviews" className="customer-surface product-reviews" aria-labelledby="reviews-title">
    <h2 id="reviews-title" ref={heading} tabIndex={-1}>Ratings and reviews</h2>
    <div aria-busy={resource.loading}>
      {resource.loading && <LoadingRows label="Loading reviews" variant="review" />}
      <ApiFeedback error={resource.error} retry={resource.retry} />
      {data && <>
        <p role="status" className="review-summary">{data.summary.reviewCount === 0 ? "No customer reviews yet." : (
          <>{data.summary.averageRating !== null && data.summary.averageRating.toFixed(1) + " out of 5 · "}
            {data.summary.reviewCount} {data.summary.reviewCount === 1 ? "review" : "reviews"}</>
        )}</p>
        {data.reviews.length > 0 && <ul className="customer-list">
          {data.reviews.map((review) => {
            const created = new Date(review.createdAt);
            return <li key={review.id} className="customer-item">
              <h3>{review.authorName ?? "Former customer"}</h3>
              <p><span className="review-stars" aria-hidden="true">{"★".repeat(review.rating)}<span>{"★".repeat(Math.max(0, 5 - review.rating))}</span></span> {review.rating} out of 5{Number.isFinite(created.valueOf()) && <> · <time dateTime={review.createdAt}>{date.format(created)}</time></>}</p>
              {review.comment && <p className="review-comment">{review.comment}</p>}
            </li>;
          })}
        </ul>}
      </>}
      {(currentPage > 1 || totalPages > 1) && <nav className="storefront-actions" aria-label="Review pages">
        <Button variant="outline" disabled={resource.loading || currentPage <= 1} onClick={() => goTo(currentPage - 1)}>Previous page</Button>
        <span>Page {currentPage}{totalPages > 0 && " of " + totalPages}</span>
        <Button variant="outline" disabled={resource.loading || currentPage >= totalPages} onClick={() => goTo(currentPage + 1)}>Next page</Button>
      </nav>}
    </div>
    <div className="customer-section">
      <CustomerOnly next={next + "#reviews"} prompt="Sign in to write a review">
        <MyReview key={slug} slug={slug} next={next + "#reviews"} refresh={refresh} />
      </CustomerOnly>
    </div>
  </section>;
}

function MyReview({ slug, next, refresh }: { slug: string; next: string; refresh: () => void }) {
  const path = "/api/users/me/reviews/" + slug;
  const resource = useCustomerResource("catalog.review.mine", path, parseOwnReview);
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const [removing, setRemoving] = useState(false);
  const review = resource.data;
  const ratingError = fieldError(resource.writeError, "rating");
  const commentError = fieldError(resource.writeError, "comment");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const rating = Number(values.get("rating"));
    const comment = String(values.get("comment") ?? "");
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) return;
    setMessage("");
    if (await resource.write("catalog.review.save", path, "PUT", { rating, comment })) {
      setRevision((previous) => previous + 1);
      setMessage("Review saved.");
      refresh();
    }
  }

  async function remove() {
    setMessage("");
    setRemoving(true);
    if (await resource.write("catalog.review.remove", path, "DELETE")) {
      setMessage("Review removed.");
      refresh();
    }
    setRemoving(false);
  }

  return <section aria-labelledby="my-review-title">
    <h3 id="my-review-title">{review ? "Edit your review" : "Write a review"}</h3>
    {resource.loading && <div className="customer-form" role="status">
      <span className="sr-only">Checking for your review</span>
      <Skeleton className="h-12 w-full max-w-60" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-11 w-28" />
    </div>}
    <ApiFeedback error={resource.error} retry={resource.retry} next={next} />
    <ApiFeedback error={resource.writeError} next={next} fieldLabels={{ rating: "Rating", comment: "Comment" }} inlineFields focus />
    <ActionConfirmation message={message} />
    {review !== undefined && <form className="customer-form" onSubmit={(event) => { void submit(event); }} aria-busy={resource.pending}>
      <fieldset disabled={resource.pending} key={review ? revision : "new"} className="review-fields">
        <Field className="max-w-60">
          <FieldLabel htmlFor="review-rating">Rating</FieldLabel>
          <NativeSelect id="review-rating" name="rating" required defaultValue={review?.rating ?? ""} aria-invalid={Boolean(ratingError)}
            aria-describedby={ratingError ? "review-rating-error" : undefined}>
            <option value="" disabled>Select a rating</option>
            {[1, 2, 3, 4, 5].map((rating) => <option value={rating} key={rating}>{rating} out of 5</option>)}
          </NativeSelect>
          {ratingError && <FieldMessage id="review-rating-error">{ratingError}</FieldMessage>}
        </Field>
        <Field>
          <FieldLabel htmlFor="review-comment">Comment <span className="field-optional">· Optional</span></FieldLabel>
          <textarea id="review-comment" name="comment" rows={4} maxLength={1000} defaultValue={review?.comment ?? ""}
            aria-describedby={commentError ? "review-comment-help review-comment-error" : "review-comment-help"} aria-invalid={Boolean(commentError)} />
          <p className="field-help" id="review-comment-help">Up to 1,000 characters.</p>
          {commentError && <FieldMessage id="review-comment-error">{commentError}</FieldMessage>}
        </Field>
        <div className="storefront-actions">
          <Button type="submit">{resource.pending && !removing ? "Saving…" : "Save review"}</Button>
          {review && <Button variant="ghost" onClick={() => { void remove(); }}>{removing ? "Removing…" : "Remove review"}</Button>}
        </div>
      </fieldset>
    </form>}
  </section>;
}
