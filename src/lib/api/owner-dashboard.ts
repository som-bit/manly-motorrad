import "server-only";
import { ownerDashboardPath, parseDashboard } from "@/lib/api/owner";
import { readServerResource } from "@/lib/api/server-resource";

export function readOwnerDashboard() {
  return readServerResource("owner.dashboard", ownerDashboardPath, parseDashboard);
}
