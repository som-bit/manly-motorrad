"use client";

import Link from "next/link";
import { ApiFeedback, CustomerOnly, useCustomerResource } from "@/components/customer-resource";
import { LoadingRows, StatePanel } from "@/components/storefront-state";
import { Button } from "@/components/ui/button";
import { ReturnForm } from "@/features/returns/return-form";
import { orderHref, safeOrderError } from "@/lib/api/orders";
import { eligibilityPath, parseEligibility } from "@/lib/api/returns";

function Eligible({ id }: { id: string }) {
  const eligibility = useCustomerResource("returns.eligibility", eligibilityPath(id), parseEligibility);
  const back = <Button asChild variant="outline"><Link href={orderHref(id)}>Back to the order</Link></Button>;
  if (eligibility.loading) return <LoadingRows label="Checking if this order can be returned" variant="cart" count={1} />;
  if (eligibility.error) return <ApiFeedback error={safeOrderError(eligibility.error, "We couldn’t check this order.")}
    next={`/orders/${id}/return`} retry={eligibility.error.status === 401 ? undefined : eligibility.retry} />;
  const { data } = eligibility;
  if (!data) return null;
  if (!data.eligible) return <StatePanel title="This order can’t be returned." description={data.message ?? "It isn’t eligible for a return."} actions={back} />;
  return <ReturnForm eligibility={data} />;
}

export function ReturnRequestPage({ id }: { id?: string }) {
  const next = id ? `/orders/${id}/return` : "/orders";
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <Link className="shopping-back" href={id ? orderHref(id) : "/orders"}>← Back to the order</Link>
    <header className="shopping-heading"><p className="eyebrow">Your account</p><h1>Request a return</h1></header>
    <CustomerOnly next={next} prompt="Sign in to request a return" ownerMessage="Use a customer account to request a return."
      fallback={<LoadingRows label="Checking your session" variant="cart" count={1} />}>
      {id ? <Eligible key={id} id={id} /> : <StatePanel title="We can’t find that order." description="It isn’t linked to the account you’re signed in with." />}
    </CustomerOnly>
  </main>;
}
