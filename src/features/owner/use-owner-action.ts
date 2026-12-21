"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/components/auth-session";
import { AuthError, requestApi, type ApiMethod } from "@/lib/api/client";
import { ownerFeedback } from "@/lib/api/owner";
import type { Page } from "@/lib/api/owner-parse";

/** One workshop write at a time, with its busy flag and error. `run` resolves to the parsed result, or undefined on failure. */
export function useOwnerAction(failureMessage = "We couldn’t save that. Try again.") {
  const { reload } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthError>();
  const running = useRef(false);
  const run = useCallback(async <T,>(operation: string, path: string, method: Exclude<ApiMethod, "GET">, body: object | undefined,
    parse: (value: unknown) => T) => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const result = await requestApi(operation, path, method, body, undefined, globalThis.crypto?.randomUUID?.());
      return parse(result.data);
    } catch (reason) {
      // Keep the API's own message and field errors for 4xx so the owner sees why; hide server faults.
      const known = reason instanceof AuthError && reason.status >= 400 && reason.status < 500 && reason.status !== 401 && reason.status !== 403
        ? reason : ownerFeedback(reason, failureMessage);
      if (known.status === 401 || known.status === 403) void reload();
      setError(known);
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [failureMessage, reload]);
  return { busy, error, run, clear: () => setError(undefined) };
}

/** A cursor-paged workshop list that reloads when `query` changes. */
export function useOwnerList<T>(operation: string, basePath: string, query: string, parse: (value: unknown) => Page<T>) {
  const { reload } = useSession();
  const [items, setItems] = useState<T[]>();
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [error, setError] = useState<AuthError>();
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async (cursor: string | undefined) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError(undefined);
    const params = new URLSearchParams(query);
    if (!params.has("limit")) params.set("limit", "20");
    if (cursor) params.set("cursor", cursor);
    try {
      const result = await requestApi(operation, basePath + "?" + params, "GET", undefined, current.signal);
      const parsed = parse(result.data);
      if (current.signal.aborted) return;
      setItems((previous) => {
        if (!cursor || !previous) return parsed.items;
        return [...previous, ...parsed.items];
      });
      setNextCursor(parsed.nextCursor === cursor ? null : parsed.nextCursor);
    } catch (reason) {
      if (current.signal.aborted) return;
      const failure = ownerFeedback(reason, "We couldn’t load this list.");
      if (failure.status === 401 || failure.status === 403) void reload();
      setError(failure);
    } finally {
      if (!current.signal.aborted) setBusy(false);
    }
  }, [operation, basePath, query, parse, reload]);

  useEffect(() => {
    // Clear stale rows when the filter changes, then read the first page.
    const start = Promise.resolve().then(() => { setItems(undefined); void load(undefined); });
    void start;
    return () => controller.current?.abort();
  }, [load, attempt]);

  return {
    items, nextCursor, error, busy, setItems,
    loadMore: () => { if (nextCursor && !busy) void load(nextCursor); },
    retry: () => setAttempt((value) => value + 1),
  };
}
