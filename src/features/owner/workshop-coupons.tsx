"use client";

import { useState } from "react";
import { AccessDenied } from "@/components/auth-session";
import { ActionConfirmation, ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { workshopDate } from "@/features/owner/owner-format";
import { useOwnerAction, useOwnerList } from "@/features/owner/use-owner-action";
import { WorkshopCouponForm } from "@/features/owner/workshop-coupon-form";
import { formatPaise } from "@/lib/api/customer";
import { hasOwnerConflict } from "@/lib/api/owner";
import {
  couponIsDeletable, couponIsExpired, ownerCouponsPath, parseDeletedCoupon, parseOwnerCouponRecord, parseOwnerCoupons, type OwnerCoupon,
} from "@/lib/api/owner-coupons";

type Editing = OwnerCoupon | "new" | null;
const discount = (coupon: OwnerCoupon) => (coupon.kind === "percent" ? `${coupon.value}% off` : `${formatPaise(coupon.value)} off`);

/** Coupon management: list, create, edit, switch on or off, and delete a coupon that was never used. */
export function WorkshopCoupons() {
  const [filter, setFilter] = useState("");
  const { items, nextCursor, error, busy, loadMore, retry, setItems } = useOwnerList(
    "owner.coupons.list", ownerCouponsPath, filter ? `active=${filter}` : "", parseOwnerCoupons);
  const [editing, setEditing] = useState<Editing>(null);
  const [message, setMessage] = useState("");
  if (error?.status === 403) return <AccessDenied />;

  function saved(coupon: OwnerCoupon, done: string) {
    setItems((rows) => (rows?.some((row) => row.id === coupon.id) ? rows.map((row) => (row.id === coupon.id ? coupon : row)) : [coupon, ...(rows ?? [])]));
    setEditing(null);
    setMessage(done);
  }
  if (editing) return <WorkshopCouponForm coupon={editing === "new" ? undefined : editing} onSaved={saved} onCancel={() => setEditing(null)} />;

  return <>
    <div className="owner-filters customer-surface">
      <label>Status<NativeSelect value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="">All coupons</option><option value="true">Active</option><option value="false">Inactive</option></NativeSelect></label>
      <div><Button onClick={() => { setMessage(""); setEditing("new"); }}>New coupon</Button></div>
    </div>
    <ActionConfirmation message={message} />
    <section className="customer-surface owner-order-results" aria-label="Coupons">
      {!items && !error && <LoadingRows label="Loading coupons" />}
      <ApiFeedback error={error} next="/admin/coupons" retry={error && error.status !== 401 ? (items ? loadMore : retry) : undefined} />
      {items && (items.length ? <ul className="owner-queue">{items.map((coupon) => <CouponRow key={coupon.id} coupon={coupon}
        onEdit={() => { setMessage(""); setEditing(coupon); }}
        onChanged={saved}
        onDeleted={(id, done) => { setItems((rows) => rows?.filter((row) => row.id !== id)); setMessage(done); }} />)}</ul>
        : <p>{filter ? "No coupons match this filter." : "No coupons yet. Create one to offer a discount at checkout."}</p>)}
      {nextCursor && !error && <div><Button variant="outline" disabled={busy} onClick={loadMore}>{busy ? "Loading more…" : "Load more"}</Button></div>}
    </section>
  </>;
}

function CouponRow({ coupon, onEdit, onChanged, onDeleted }: {
  coupon: OwnerCoupon; onEdit: () => void; onChanged: (coupon: OwnerCoupon, message: string) => void; onDeleted: (id: string, message: string) => void;
}) {
  const action = useOwnerAction("We couldn’t update that coupon. Try again.");
  const [confirming, setConfirming] = useState(false);
  const expired = couponIsExpired(coupon);
  const limit = coupon.usageLimit === null ? "no limit" : `of ${coupon.usageLimit}`;
  async function toggle() {
    const next = await action.run("owner.coupons.update", `${ownerCouponsPath}/${coupon.id}`, "PATCH", { active: !coupon.active }, parseOwnerCouponRecord);
    if (next) onChanged(next, `Coupon ${next.code} ${next.active ? "activated" : "deactivated"}.`);
  }
  async function remove() {
    const id = await action.run("owner.coupons.delete", `${ownerCouponsPath}/${coupon.id}`, "DELETE", undefined, parseDeletedCoupon);
    if (id) onDeleted(id, `Coupon ${coupon.code} deleted.`);
    else setConfirming(false);
  }
  return <li>
    <div>
      <p><strong className="mono">{coupon.code}</strong> · <span className="order-status" data-status={coupon.active && !expired ? "paid" : "canceled"}>
        {!coupon.active ? "Inactive" : expired ? "Expired" : "Active"}</span></p>
      <p>{discount(coupon)}{coupon.maxDiscountPaise !== null && ` (up to ${formatPaise(coupon.maxDiscountPaise)})`}
        {coupon.minSubtotalPaise > 0 && ` · minimum order ${formatPaise(coupon.minSubtotalPaise)}`}</p>
      <p className="field-help">
        {coupon.expiresAt ? `Expires ${workshopDate(coupon.expiresAt)}` : "No expiry"}
        {coupon.startsAt && ` · starts ${workshopDate(coupon.startsAt)}`}
        {` · used ${coupon.usedCount} ${limit}`}{coupon.public && " · listed at checkout"}
      </p>
      {coupon.description && <p className="field-help">{coupon.description}</p>}
      {hasOwnerConflict(action.error, "coupon_used")
        ? <p className="form-error" role="alert">This coupon has been used, so it can’t be deleted. Deactivate it instead.</p>
        : <ApiFeedback error={action.error} next="/admin/coupons" />}
      <div className="storefront-actions">
        <Button variant="outline" disabled={action.busy} onClick={onEdit}>Edit<span className="sr-only"> {coupon.code}</span></Button>
        <Button variant="outline" disabled={action.busy} onClick={() => { void toggle(); }}>
          {coupon.active ? "Deactivate" : "Activate"}<span className="sr-only"> {coupon.code}</span></Button>
        {couponIsDeletable(coupon) && !confirming && <Button variant="ghost" disabled={action.busy} onClick={() => setConfirming(true)}>Delete<span className="sr-only"> {coupon.code}</span></Button>}
        {confirming && <>
          <Button variant="destructive" disabled={action.busy} onClick={() => { void remove(); }}>{action.busy ? "Deleting…" : `Delete ${coupon.code} for good`}</Button>
          <Button variant="outline" disabled={action.busy} onClick={() => setConfirming(false)}>Keep it</Button>
        </>}
      </div>
    </div>
  </li>;
}
