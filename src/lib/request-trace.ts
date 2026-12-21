import "server-only";
import { randomUUID } from "node:crypto";
import { REQUEST_ID_HEADER, validRequestId } from "@/lib/request-id";

export function startRequestTrace(operation: string, incomingId?: string | null) {
  const requestId = validRequestId(incomingId) ?? randomUUID();
  const enabled = process.env.NODE_ENV !== "production" && process.env.MANLY_DEBUG === "1";
  const start = enabled ? performance.now() : 0;

  function complete(status: number, outcome: "response" | "unavailable" = "response") {
    // Always on, also in production: a failing upstream must be findable. The id is the one sent to the
    // backend as X-Request-Id, so both logs join on it. Operation names, status and the id only; no
    // URLs, query strings, bodies, cookies or personal data.
    if (status >= 500 || outcome === "unavailable") {
      console.error(JSON.stringify({ time: new Date().toISOString(), service: "storefront", event: "proxy.error", operation, requestId, status, outcome }));
    }
    if (enabled) {
      const time = new Date().toISOString();
      const durationMs = Math.round(performance.now() - start);
      if (process.env.MANLY_LOG_FORMAT !== "json") {
        const note = outcome === "unavailable" ? "  upstream unavailable" : "";
        console.debug(`${time.slice(11, 23)}Z  DEBUG  WEB   ${operation} → ${status}  ${durationMs} ms${note}  req=${requestId}`);
        return;
      }
      console.debug(JSON.stringify({
        time,
        service: "storefront",
        event: "api.request",
        operation,
        requestId,
        status,
        outcome,
        durationMs,
      }));
    }
  }

  function reply(response: Response, outcome?: "unavailable") {
    response.headers.set(REQUEST_ID_HEADER, requestId);
    complete(response.status, outcome);
    return response;
  }

  return { requestId, complete, reply };
}
