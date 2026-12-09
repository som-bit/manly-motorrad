import type { Metadata } from "next";
import { policies } from "@/data/policies";
import { PolicyPage } from "@/features/policies/policy-page";

const policy = policies.shipping;
export const metadata: Metadata = { title: policy.title, description: policy.description };

export default function Page() {
  return <PolicyPage policy={policy} />;
}
