"use client";

import Link from "next/link";
import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useOwnerList } from "@/features/owner/use-owner-action";
import { workshopDate } from "@/features/owner/owner-format";
import { finishLabel } from "@/lib/api/enquiries";
import {
  enquiryStatuses, enquiryStatusLabel, ownerEnquiriesPath, ownerEnquiryHref, parseOwnerEnquiries, quoteStatusLabel,
} from "@/lib/api/owner-enquiries";

/** The enquiry inbox: newest first, filter by status, one row per enquiry. */
export function WorkshopEnquiries() {
  const [status, setStatus] = useState("");
  const query = status ? "status=" + status : "";
  const { items, nextCursor, error, busy, loadMore, retry } = useOwnerList("owner.enquiries.list", ownerEnquiriesPath, query, parseOwnerEnquiries);
  if (error?.status === 403) return <AccessDenied />;
  return <>
    <div className="owner-filters customer-surface">
      <label>Status<NativeSelect value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All enquiries</option>
        {enquiryStatuses.map((value) => <option key={value} value={value}>{enquiryStatusLabel[value]}</option>)}
      </NativeSelect></label>
    </div>
    <section className="customer-surface owner-order-results" aria-label="Enquiries matching the filter">
      {!items && !error && <LoadingRows label="Loading enquiries" />}
      <ApiFeedback error={error} next="/admin/enquiries" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">
        {items.map((enquiry) => <li key={enquiry.id}>
          <div>
            <Link className="order-link" href={ownerEnquiryHref(enquiry.id)}>{enquiry.part}</Link>
            <p className="field-help">{[`${enquiry.bike.modelName} ${enquiry.bike.year}`, finishLabel[enquiry.finish], enquiry.customerName,
              workshopDate(enquiry.createdAt)].filter(Boolean).join(" · ")}</p>
            <p className="field-help">{enquiry.photoCount} photo{enquiry.photoCount === 1 ? "" : "s"} · {enquiry.noteCount} note{enquiry.noteCount === 1 ? "" : "s"}</p>
          </div>
          <div className="owner-order-states">
            <span className="order-status" data-status={enquiry.status}>{enquiryStatusLabel[enquiry.status]}</span>
            {enquiry.latestQuoteStatus && <span className="field-help">Quote: {quoteStatusLabel[enquiry.latestQuoteStatus]}</span>}
          </div>
        </li>)}
      </ul> : <p>No enquiries match this filter.</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
      {items && <p className="sr-only" role="status">{busy ? "Loading" : `${items.length} enquiries shown`}</p>}
    </section>
  </>;
}
