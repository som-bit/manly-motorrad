import { StatePanel } from "@/components/storefront-state";
import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { WorkshopSiteContent } from "@/features/owner/workshop-site-content";
import { readSiteContent } from "@/lib/api/site-content-server";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Site content", robots: noIndex };
export const dynamic = "force-dynamic";

export default async function SiteContentPage() {
  const content = await readSiteContent(true);
  return <WorkshopOrdersShell title="Site content" next="/admin/site-content">
    {content ? <WorkshopSiteContent initial={content} />
      : <StatePanel title="We couldn’t load the site content." description="Reload the page to try again." />}
  </WorkshopOrdersShell>;
}
