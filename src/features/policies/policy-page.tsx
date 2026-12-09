import type { ReactNode } from "react";
import type { Policy } from "@/data/policies";

/** Plain long-form page for a policy: heading, intro and titled sections. */
export function PolicyPage({ policy, children }: { policy: Pick<Policy, "title" | "intro"> & Partial<Pick<Policy, "sections">>; children?: ReactNode }) {
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Policies</p><h1>{policy.title}</h1></header>
    <div className="policy-body">
      <p>{policy.intro}</p>
      {policy.sections?.map(({ heading, body }) => <section key={heading}>
        <h2>{heading}</h2>
        {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </section>)}
      {children}
    </div>
  </main>;
}
