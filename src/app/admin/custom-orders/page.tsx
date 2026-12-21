import { WorkshopOrdersShell } from "@/features/owner/workshop-orders-shell";
import { ProductionBoard } from "@/features/owner/production-board";
import { noIndex } from "@/lib/site";

export const metadata = { title: "Production board", robots: noIndex };
export const dynamic = "force-dynamic";

export default function ProductionBoardPage() {
  return <WorkshopOrdersShell title="Production board" next="/admin/custom-orders"><ProductionBoard /></WorkshopOrdersShell>;
}
