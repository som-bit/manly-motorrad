"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { SessionServiceError, useSession } from "@/components/auth-session";
import { LoadingRows } from "@/components/storefront-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthError, requestApi, type ApiMethod } from "@/lib/auth-client";
import { logBrowserEvent } from "@/lib/browser-api";

type Load<T> = { path: string; attempt: number } & ({ data: T; error?: never } | { data?: never; error: AuthError });

function asApiError(error: unknown, requestId?: string) {
  return error instanceof AuthError ? error : new AuthError("We couldn’t read the service response. Try again.", 502, [], null, requestId);
}

export function useCustomerResource<T>(operation: string, path: string, parse: (data: unknown) => T) {
  const { reload } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<Load<T>>();
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [writeFailure, setWriteFailure] = useState<{ target: string; error: AuthError } | null>(null);
  const writing = useRef<AbortController | null>(null);
  const activeLoad = load?.path === path && load.attempt === attempt ? load : undefined;

  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      let requestId: string | undefined;
      try {
        const result = await requestApi(operation, path, "GET", undefined, controller.signal);
        requestId = result.requestId;
        if (!controller.signal.aborted) setLoad({ path, attempt, data: parse(result.data) });
      } catch (error) {
        if (controller.signal.aborted) return;
        const failure = asApiError(error, requestId);
        setLoad({ path, attempt, error: failure });
        if (failure.status === 401 && path.startsWith("/api/users/")) void reload();
      }
    }
    void read();
    return () => controller.abort();
  }, [operation, path, parse, attempt, reload]);

  useEffect(() => () => writing.current?.abort(), []);

  async function write(operation: string, target: string, method: Exclude<ApiMethod, "GET">, body?: object) {
    if (!activeLoad || activeLoad.error || writing.current) return false;
    const controller = new AbortController();
    writing.current = controller;
    setPendingTarget(target);
    setWriteFailure(null);
    let requestId: string | undefined;
    try {
      const result = await requestApi(operation, target, method, body, controller.signal);
      requestId = result.requestId;
      if (controller.signal.aborted) return false;
      setLoad({ path, attempt, data: parse(result.data) });
      return true;
    } catch (error) {
      if (controller.signal.aborted) return false;
      const failure = asApiError(error, requestId);
      setWriteFailure({ target, error: failure });
      if (failure.status === 401) void reload();
      return false;
    } finally {
      if (!controller.signal.aborted) {
        writing.current = null;
        setPendingTarget(null);
      }
    }
  }

  const refresh = useCallback(() => {
    if (!writing.current) {
      setWriteFailure(null);
      setAttempt((current) => current + 1);
    }
  }, []);

  function retry() {
    if (writing.current) return;
    logBrowserEvent("ui.retry", activeLoad?.error?.requestId ?? writeFailure?.error.requestId);
    refresh();
  }

  return {
    data: activeLoad?.data, error: activeLoad?.error, loading: !activeLoad,
    pending: pendingTarget !== null, writeTarget: pendingTarget ?? writeFailure?.target,
    writeError: writeFailure?.error, clearWriteError: () => setWriteFailure(null), retry, refresh, write,
  };
}

export function SignInLink({ next, children = "Sign in" }: { next: string; children?: React.ReactNode }) {
  return <Button asChild variant="outline"><Link href={`/login?next=${encodeURIComponent(next)}`}>{children}</Link></Button>;
}

export function CustomerOnly({ next, prompt, ownerMessage, children, fallback }: {
  next: string; prompt?: string; ownerMessage?: string; children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { session } = useSession();
  if (session.status === "loading") return fallback ?? <LoadingRows label="Checking your session" count={1} />;
  if (session.status === "error") return <SessionServiceError />;
  if (!session.user) return prompt ? <SignInLink next={next}>{prompt}</SignInLink> : null;
  if (session.user.role !== "customer") return ownerMessage ? <p>{ownerMessage}</p> : null;
  return <Fragment key={session.user.id}>{children}</Fragment>;
}

export function ApiFeedback({ error, retry, next, fieldLabels, focus = false, inlineFields = false }: {
  error?: AuthError | null; retry?: () => void; next?: string; fieldLabels?: Record<string, string>;
  focus?: boolean; inlineFields?: boolean;
}) {
  const alert = useRef<HTMLDivElement>(null);
  const message = error?.message;
  const requestId = error?.requestId;
  useEffect(() => {
    if (focus && message) alert.current?.focus();
  }, [focus, message, requestId]);
  if (!error) return null;
  const fields = inlineFields ? error.fields.filter(({ field }) => !fieldLabels?.[field]) : error.fields;
  return <Alert className="customer-error" variant="destructive" ref={alert} tabIndex={focus ? -1 : undefined}>
    <div>
      <p>{error.message}</p>
      {fields.length > 0 && <ul>{fields.map(({ field, message }, index) =>
        <li key={`${field}-${index}`}>{fieldLabels?.[field] ? fieldLabels[field] + " — " : ""}{message}</li>)}</ul>}
      {error.status === 429 && error.retryAfter && <p>Try again after {error.retryAfter} seconds.</p>}
    </div>
    {(retry || (error.status === 401 && next)) && <div className="storefront-actions">
      {error.status === 401 && next && <SignInLink next={next} />}
      {retry && <Button variant="outline" onClick={retry}>Try again</Button>}
    </div>}
  </Alert>;
}

export function ActionConfirmation({ message, children }: { message: string; children?: React.ReactNode }) {
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) status.current?.focus();
  }, [message]);
  if (!message) return null;
  return <Alert role="group" variant="success" className="customer-confirmation">
    <p ref={status} tabIndex={-1} role="status">{message}</p>
    {children && <div className="storefront-actions">{children}</div>}
  </Alert>;
}

export function fieldError(error: AuthError | null | undefined, field: string) {
  return error?.fields.find((entry) => entry.field === field)?.message;
}
