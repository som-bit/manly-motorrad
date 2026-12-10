"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/auth-session";
import { ApiFeedback } from "@/components/customer-resource";
import { LoadingRows } from "@/components/storefront-state";
import { WorkshopShippingForm } from "@/features/owner/workshop-shipping-form";
import type { AuthError } from "@/lib/api/client";
import { ownerFeedback, ownerRequest } from "@/lib/api/owner";
import { ownerSettingsPath, parseShippingSettings, type ShippingSettings } from "@/lib/api/owner-shipping";

/** Loads the current shipping settings, then hands them to the form. */
export function WorkshopShipping() {
  const { reload } = useSession();
  const [settings, setSettings] = useState<ShippingSettings>();
  const [error, setError] = useState<AuthError>();
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => { setError(undefined); setAttempt((value) => value + 1); }, []);

  useEffect(() => {
    const controller = new AbortController();
    ownerRequest("owner.settings.read", ownerSettingsPath, parseShippingSettings, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setSettings(result); },
      (reason) => {
        if (controller.signal.aborted) return;
        const failure = ownerFeedback(reason, "We couldn’t load your shipping settings.");
        if (failure.status === 401 || failure.status === 403) void reload();
        setError(failure);
      });
    return () => controller.abort();
  }, [attempt, reload]);

  if (settings) return <WorkshopShippingForm initial={settings} />;
  if (error) return <ApiFeedback error={error} next="/admin/settings/shipping" retry={error.status === 401 ? undefined : retry} />;
  return <LoadingRows label="Loading shipping settings" />;
}
