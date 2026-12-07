"use client";

import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { instagramPermalink, instagramPostUrl } from "@/lib/storefront-validation";

type InstagramWindow = Window & { instgrm?: { Embeds?: { process(): void } } };

export function InstagramSource({ url, credit, embedEnabled = false }: {
  url: string;
  credit?: string | null;
  embedEnabled?: boolean;
}) {
  const [requested, setRequested] = useState(false);
  const headingId = useId();
  const source = instagramPostUrl(url);
  if (!source) return null;
  const host = new URL(source).hostname;
  const permalink = embedEnabled ? instagramPermalink(source) : null;
  const name = credit?.trim();

  return (
    <section className="customer-surface instagram-source" aria-labelledby={headingId}>
      <h2 id={headingId}>Instagram source</h2>
      <div className="instagram-source-row">
        <p>Source: {name ? <bdi>{name}</bdi> : "Instagram"}</p>
        <Button asChild variant="outline">
          <a href={source} target="_blank" rel="noopener noreferrer">Open on {host} <span aria-hidden="true">↗</span></a>
        </Button>
      </div>
      {permalink && (
        <div className="instagram-embed-controls">
          <Button variant="outline" aria-disabled={requested} onClick={() => setRequested(true)}>
            {requested ? "Instagram post requested" : "Load Instagram post"}
          </Button>
          {requested && <InstagramEmbed permalink={permalink} />}
        </div>
      )}
    </section>
  );
}

function InstagramEmbed({ permalink }: { permalink: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "rendered" | "unavailable">("loading");

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const update = () => {
      const frame = node.querySelector("iframe");
      if (!frame) return;
      if (!frame.title) frame.title = "Instagram post";
      setStatus("rendered");
    };
    const observer = new MutationObserver(update);
    observer.observe(node, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => {
      if (!node.querySelector("iframe")) setStatus("unavailable");
    }, 10000);
    update();
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, []);

  function renderEmbed() {
    const node = host.current;
    const embeds = (window as InstagramWindow).instgrm?.Embeds;
    if (!node || !embeds) {
      setStatus("unavailable");
      return;
    }
    if (node.firstChild) return;
    // Instagram replaces this placeholder itself. React owns only the surrounding node.
    const placeholder = document.createElement("blockquote");
    placeholder.className = "instagram-media";
    placeholder.setAttribute("data-instgrm-permalink", permalink);
    placeholder.setAttribute("data-instgrm-version", "14");
    node.append(placeholder);
    try {
      embeds.process();
    } catch {
      setStatus("unavailable");
    }
  }

  return (
    <>
      <p className="field-help" role="status">
        {status === "loading" && "Loading the Instagram post… "}
        {status === "unavailable" && "Instagram is unavailable or taking longer than expected. "}
        If the post isn’t displayed, use the original link above.
      </p>
      <div className="instagram-embed-frame" ref={host} />
      <Script id="instagram-embed" src="https://www.instagram.com/embed.js" strategy="afterInteractive"
        onLoad={renderEmbed} onReady={renderEmbed} onError={() => setStatus("unavailable")} />
    </>
  );
}
