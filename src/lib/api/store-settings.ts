import "server-only";
import { cache } from "react";
import { REQUEST_ID_HEADER } from "@/lib/request-id";
import { startRequestTrace } from "@/lib/request-trace";

// Public store contact settings the owner edits in the dashboard (GET /api/store-settings).
export type StoreContact = { supportEmail: string | null; whatsappNumber: string | null };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const whatsappPattern = /^\+[1-9][0-9]{7,14}$/;

function parseContact(value: unknown): StoreContact {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid store settings");
  const { supportEmail, whatsappNumber } = value as Record<string, unknown>;
  if (supportEmail !== null && (typeof supportEmail !== "string" || !emailPattern.test(supportEmail))) throw new Error("Invalid support email");
  if (whatsappNumber !== null && (typeof whatsappNumber !== "string" || !whatsappPattern.test(whatsappNumber))) throw new Error("Invalid WhatsApp number");
  return { supportEmail, whatsappNumber };
}

/** Owner contact details, refreshed every 5 minutes; null when the service is unavailable. */
export const readStoreContact = cache(async (): Promise<StoreContact | null> => {
  const trace = startRequestTrace("store.settings");
  try {
    const origin = process.env.API_UPSTREAM_ORIGIN;
    if (!origin) throw new Error("Missing API origin");
    const response = await fetch(new URL("/api/store-settings", origin), {
      headers: { Accept: "application/json", [REQUEST_ID_HEADER]: trace.requestId },
      next: { revalidate: 300 }, redirect: "manual", signal: AbortSignal.timeout(5000),
    });
    if (response.status !== 200) {
      trace.complete(response.status);
      return null;
    }
    const envelope = await response.json();
    if (envelope?.success !== true) throw new Error("Invalid store settings response");
    const contact = parseContact(envelope.data);
    trace.complete(200);
    return contact;
  } catch {
    trace.complete(502, "unavailable");
    return null;
  }
});
