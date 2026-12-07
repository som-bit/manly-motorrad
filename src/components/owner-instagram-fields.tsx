"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthError, requestApi } from "@/lib/auth-client";
import { instagramPermalink, instagramPostUrl } from "@/lib/storefront-validation";

type PreviewState = "idle" | "checking" | "embeddable" | "link_only";

const previewMessages = {
  idle: "",
  checking: "Checking Instagram preview…",
  embeddable: "Embeddable. You can enable the embed for shoppers.",
  link_only: "Link only. Instagram couldn’t confirm an embed. Leave the option off to publish the link and credit only.",
};

export function OwnerInstagramFields({ invalidUrl, invalidCredit, invalidEmbed }: {
  invalidUrl: boolean;
  invalidCredit: boolean;
  invalidEmbed: boolean;
}) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<PreviewState>("idle");
  const [error, setError] = useState("");
  const [invalidInput, setInvalidInput] = useState(false);
  const activeCheck = useRef<AbortController | null>(null);

  useEffect(() => () => activeCheck.current?.abort(), []);

  function changeUrl(value: string) {
    activeCheck.current?.abort();
    activeCheck.current = null;
    setUrl(value);
    setStatus("idle");
    setError("");
    setInvalidInput(false);
  }

  async function checkPreview() {
    if (activeCheck.current) return;
    const submittedUrl = instagramPostUrl(url.trim());
    if (!submittedUrl) {
      setInvalidInput(true);
      setError("Enter an HTTPS Instagram post or Reel link to check its preview.");
      return;
    }

    const controller = new AbortController();
    activeCheck.current = controller;
    setInvalidInput(false);
    setError("");
    setStatus("checking");
    try {
      const result = await requestApi("owner.instagram.preview", "/api/owner/instagram/preview", "POST", { instagramUrl: submittedUrl }, controller.signal);
      if (controller.signal.aborted || activeCheck.current !== controller) return;
      const data = result.data as { instagramUrl?: unknown; status?: unknown } | null;
      if (result.status !== 200 || data?.instagramUrl !== instagramPermalink(submittedUrl) ||
        (data?.status !== "embeddable" && data?.status !== "link_only")) {
        throw new Error("Invalid Instagram preview response");
      }
      setStatus(data.status);
    } catch (failure) {
      if (controller.signal.aborted || activeCheck.current !== controller) return;
      setStatus("idle");
      if (failure instanceof AuthError && (failure.status === 401 || failure.status === 403)) {
        setError("Check that you’re signed in as the workshop owner, then try again.");
      } else if (failure instanceof AuthError && failure.status === 429) {
        setError("Too many preview checks. Wait a moment and try again, or publish with the link and creator credit.");
      } else {
        setError("Couldn’t check the preview. Try again, or publish with the link and creator credit.");
      }
    } finally {
      if (activeCheck.current === controller) activeCheck.current = null;
    }
  }

  const checked = status === "embeddable" || status === "link_only";
  return (
    <section className="instagram-owner-fields" aria-labelledby="instagram-fields-title">
      <h3 id="instagram-fields-title">Instagram</h3>
      <label htmlFor="instagramUrl">Instagram post or Reel <span className="field-optional">Optional</span>
        <input id="instagramUrl" name="instagramUrl" type="url" maxLength={2048} value={url}
          onChange={(event) => changeUrl(event.currentTarget.value)}
          aria-describedby={invalidInput ? "instagram-url-help instagram-preview-error" : "instagram-url-help"}
          aria-invalid={invalidUrl || invalidInput} />
        <span className="field-help" id="instagram-url-help">Use an HTTPS link to a post or Reel on Instagram.</span>
      </label>
      <label htmlFor="instagramCredit">Creator credit <span className="field-optional">Optional</span>
        <input id="instagramCredit" name="instagramCredit" maxLength={80} aria-describedby="instagram-credit-help" aria-invalid={invalidCredit} />
        <span className="field-help" id="instagram-credit-help">Enter the creator’s name or @handle.</span>
      </label>
      <div className="instagram-preview-controls">
        <Button variant="outline" aria-disabled={status === "checking"} aria-controls="instagram-preview-status"
          onClick={() => { void checkPreview(); }}>
          {status === "checking" ? "Checking preview…" : "Check preview"}
        </Button>
        <p id="instagram-preview-status" role="status" className="field-help">{previewMessages[status]}</p>
      </div>
      {error && <p id="instagram-preview-error" role="alert" className="form-error">{error}</p>}
      {checked && <label className="instagram-owner-option" htmlFor="instagramEmbedEnabled">
        <input id="instagramEmbedEnabled" name="instagramEmbedEnabled" type="checkbox" value="true"
          aria-invalid={invalidEmbed} aria-describedby="instagram-preview-status" />
        <span>Show Instagram embed on product page</span>
      </label>}
    </section>
  );
}
